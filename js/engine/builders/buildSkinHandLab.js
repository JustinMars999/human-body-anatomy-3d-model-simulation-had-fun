import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';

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
    subMode: 'skin_histology', // 'skin_histology' | 'hand_wrist' | 'leg_knee'
    carpalReleased: false,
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

  [[-0.55, 0.15, -0.18], [0.52, -0.15, -0.05]].forEach(([hx, hz, tilt]) => {
    const foll = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.92, 8, 14), follMat);
    foll.position.set(hx, 0.15, hz);
    foll.rotation.z = tilt;
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx - tilt * 0.5, -0.25, hz),
      new THREE.Vector3(hx, 0.92, hz),
      new THREE.Vector3(hx + 0.26, 1.48, hz + 0.06),
      new THREE.Vector3(hx + 0.52, 1.72, hz + 0.1),
    ]);
    const hair = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 22, 0.032, 8, false), hairMat);
    const arrector = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.52, 6, 10), muscleMat);
    arrector.position.set(hx + 0.26, 0.42, hz + 0.04);
    arrector.rotation.z = -0.78;
    for (let s = 0; s < 4; s++) {
      const ac = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glandMat);
      ac.position.set(hx - 0.13 + (s % 2) * 0.06, 0.48 - Math.floor(s / 2) * 0.09, hz + 0.05);
      skinGroup.add(ac);
    }
    skinGroup.add(foll, hair, arrector);
  });

  // Eccrine Sweat Gland
  const ductCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, -0.15, 0.38),
    new THREE.Vector3(0.28, -0.05, 0.32),
    new THREE.Vector3(0.14, 0.08, 0.42),
    new THREE.Vector3(0.24, 0.36, 0.36),
    new THREE.Vector3(0.22, 0.97, 0.34),
  ]);
  skinGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ductCurve, 32, 0.032, 10, false), new THREE.MeshStandardMaterial({ color: 0xfcd34d })));

  // Pacinian Corpuscle
  const pac = new THREE.Group();
  [0.14, 0.1, 0.06].forEach((r) => pac.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 22), new THREE.MeshStandardMaterial({ color: 0xfde047 }))));
  pac.position.set(-0.04, -0.16, 0.48);
  skinGroup.add(pac);

  // Vessels & Nerve
  skinGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.85, -0.4, 0.56), new THREE.Vector3(0.02, 0.48, 0.48), new THREE.Vector3(0.65, -0.38, 0.58)]), 28, 0.028, 8, false), artMat),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.78, -0.46, 0.62), new THREE.Vector3(0.1, 0.44, 0.52), new THREE.Vector3(0.72, -0.44, 0.64)]), 28, 0.028, 8, false), veinMat),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.4, -0.58, 0.48), new THREE.Vector3(-0.04, -0.16, 0.48), new THREE.Vector3(0.0, 0.55, 0.25)]), 22, 0.018, 8, false), nerveMat)
  );

  // Clickable 3D Labels for EVERY Skin Structure!
  addPin(skinGroup, 'Hair Shaft', [-0.25, 1.55, 0.2], '#78350f', 'Keratinized protein filament emerging from hair follicle; provides thermal insulation and light touch sensation.');
  addPin(skinGroup, 'Epidermis (Outer Barrier)', [0.95, 0.9, 0.5], '#d97706', 'Stratified squamous epithelium forming waterproof barrier against microbes & UV; 1st-degree burns affect this layer only.');
  addPin(skinGroup, 'Dermis (Collagen & Glands)', [1.0, 0.28, 0.5], '#ec4899', 'Dense connective tissue providing skin strength/elasticity; holds blood vessels, nerves, sweat & oil glands (2nd-degree burns reach here).');
  addPin(skinGroup, 'Hypodermis (Adipose Fat)', [0.98, -0.48, 0.5], '#eab308', 'Subcutaneous fat layer for energy storage, shock absorption, insulation, and subcutaneous injection site (e.g., insulin).');
  addPin(skinGroup, 'Sebaceous (Oil) Gland', [-0.74, 0.48, 0.25], '#f59e0b', 'Secretes sebum (natural oil) into hair follicle to lubricate hair and waterproof skin.');
  addPin(skinGroup, 'Arrector Pili Muscle', [-0.22, 0.52, 0.25], '#dc2626', 'Tiny smooth muscle (sympathetic control) that contracts in cold/fear to pull hair upright ("goosebumps").');
  addPin(skinGroup, 'Eccrine Sweat Gland', [0.3, 0.85, 0.42], '#ca8a04', 'Coiled tubular gland secreting watery sweat onto skin pores for evaporative body cooling.');
  addPin(skinGroup, 'Pacinian Corpuscle', [-0.08, -0.16, 0.62], '#eab308', 'Onion-like deep mechanoreceptor detecting high-frequency vibration and firm pressure.');
  addPin(skinGroup, 'Cutaneous Artery & Vein', [0.55, -0.25, 0.68], '#e11d48', 'Dermal vascular plexus delivering oxygen/nutrients and dilating/constricting for thermoregulation.');

  // =========================================================================
  // SUB-MODE 2: PALMAR SURGICAL HAND & CARPAL TUNNEL (FULLY LABELED!)
  // =========================================================================
  const handGroup = new THREE.Group();
  handGroup.visible = false;
  root.add(handGroup);

  const radius = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.95, 16), boneMat);
  radius.position.set(0.18, -1.15, -0.06);
  const ulna = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.95, 16), boneMat);
  ulna.position.set(-0.18, -1.15, -0.06);
  handGroup.add(radius, ulna);

  for (let i = -1.5; i <= 1.5; i += 1) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), boneMat);
    c.position.set(i * 0.16, -0.56, -0.08);
    handGroup.add(c);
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
    handGroup.add(meta, phal, tendon, lumb);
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
  handGroup.add(thumb, thenar, fcu);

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
  // SUB-MODE 3: SURGICAL LEG, KNEE & FOOT ANATOMY (NEW — User Requested!)
  // =========================================================================
  const legGroup = new THREE.Group();
  legGroup.visible = false;
  root.add(legGroup);

  const fem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.25, 18), boneMat);
  fem.position.set(0, 0.72, 0);
  const pat = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), boneMat);
  pat.scale.set(0.95, 1.05, 0.55);
  pat.position.set(0, 0.04, 0.17);
  const tib = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 1.28, 18), boneMat);
  tib.position.set(-0.04, -0.68, 0);
  const fib = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 1.2, 12), boneMat);
  fib.position.set(0.15, -0.7, -0.04);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.58), boneMat);
  foot.position.set(0.02, -1.38, 0.16);
  legGroup.add(fem, pat, tib, fib, foot);

  // Quadriceps (front thigh) + Calf/Gastrocnemius (back leg) + Achilles Tendon
  const qM = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.72, 8, 16), muscleMat);
  qM.position.set(0, 0.74, 0.14);
  const calfM = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.52, 8, 16), muscleMat);
  calfM.position.set(0.02, -0.45, -0.15);
  const achT = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.56, 10), tendonMat);
  achT.position.set(0.02, -1.06, -0.13);
  legGroup.add(qM, calfM, achT);

  // ACL & MCL Ligaments at Knee
  const acl = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8), tendonMat);
  acl.position.set(0, 0.02, 0.02);
  acl.rotation.z = 0.45;
  const mcl = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.08), tendonMat);
  mcl.position.set(-0.14, 0.02, 0.02);
  legGroup.add(acl, mcl);

  // Femoral -> Popliteal -> Tibial Artery + Sciatic -> Common Fibular Nerve (wraps fibular neck!)
  legGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.14, 1.32, 0.08), new THREE.Vector3(-0.12, 0.6, 0.04), new THREE.Vector3(-0.02, 0.0, -0.14), new THREE.Vector3(-0.04, -1.28, 0.12)]), 28, 0.024, 8, false), artMat),
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.04, 1.32, -0.15), new THREE.Vector3(0.06, 0.15, -0.16), new THREE.Vector3(0.2, -0.15, -0.02), new THREE.Vector3(0.18, -1.25, 0.06)]), 28, 0.022, 8, false), nerveMat)
  );

  // Clickable 3D Labels for EVERY Leg & Knee Structure!
  addPin(legGroup, 'Femur & Quadriceps', [-0.22, 0.82, 0.2], '#dc2626', 'Femur is the strongest bone; Quadriceps extends the knee via the Patellar Tendon (Femoral nerve).');
  addPin(legGroup, 'Patella & ACL / MCL Ligaments', [-0.24, 0.05, 0.22], '#0284c7', 'ACL prevents forward tibial slide; MCL resists lateral impact ("Unhappy Triad" = ACL + MCL + Medial Meniscus!).');
  addPin(legGroup, 'Common Fibular Nerve (Danger Zone!)', [0.34, -0.16, 0.06], '#eab308', 'Wraps superficially around the lateral neck of the Fibula — injury from leg casts or trauma causes "Foot Drop"!');
  addPin(legGroup, 'Femoral → Popliteal Artery', [-0.26, 0.42, 0.14], '#e11d48', 'Main lower-limb arterial highway; always check Dorsalis Pedis foot pulse after any knee dislocation.');
  addPin(legGroup, 'Tibia & Fibula', [-0.22, -0.68, 0.14], '#94a3b8', 'Tibia (medial shinbone) bears ~88% of body weight; Fibula (lateral) stabilizes the ankle joint.');
  addPin(legGroup, 'Gastrocnemius & Achilles Tendon', [0.24, -0.82, -0.18], '#b91c1c', 'Powerful calf plantarflexor inserting on Calcaneus; tested clinically by Thompson squeeze test for Achilles rupture.');

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      skinGroup.visible = state.subMode === 'skin_histology';
      handGroup.visible = state.subMode === 'hand_wrist';
      legGroup.visible = state.subMode === 'leg_knee';
    }
    if (typeof params.carpalReleased === 'boolean') state.carpalReleased = params.carpalReleased;
  };

  const update = (time, dt) => {
    const k = Math.min(1, dt * 6);
    if (handGroup.visible) {
      const split = state.carpalReleased ? 0.38 : 0.21;
      tclLeft.position.x = THREE.MathUtils.lerp(tclLeft.position.x, -split, k);
      tclRight.position.x = THREE.MathUtils.lerp(tclRight.position.x, split, k);
      nerveMat.emissiveIntensity = state.carpalReleased ? 0.8 + Math.sin(time * 4) * 0.25 : 0.3;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, carpalReleased: state.carpalReleased });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.35, 0.35, 3.85], target: [0, 0.0, 0] },
  };
}
