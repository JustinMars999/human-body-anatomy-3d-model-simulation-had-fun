import * as THREE from 'three';

/**
 * Hospital-Grade Educational Surgical Trainer: Male Circumcision (5 Clinical Techniques)
 * Non-graphic medical silicone training pad style (matching university OSCE / surgical skills lab trainers).
 * Techniques:
 *  1) forceps_guided  - Forceps-Guided Method
 *  2) sleeve_resection - Sleeve Resection Method
 *  3) dorsal_slit     - Dorsal Slit Method
 *  4) plastibell      - Plastibell Ring Clamp Technique (Figs 1-4)
 *  5) stapler_zsr     - Disposable Circular Stapler (ZSR) with labeled parts & firing animation
 */
export function buildSurgicalCircumcisionLab() {
  const root = new THREE.Group();
  root.name = 'SurgicalCircumcisionRoot';

  const state = {
    method: 'forceps_guided', // 'forceps_guided' | 'sleeve_resection' | 'dorsal_slit' | 'plastibell' | 'stapler_zsr'
    stage: 2, // 0=Before, 1=Anesthesia/Prep, 2=Active Technique, 3=Closure/Healing, 4=Post-Op Healed
    fireProgress: 0,
    firing: false,
  };

  // Materials (Clean medical silicone trainer & brushed stainless steel instruments)
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xf0c2a8, roughness: 0.52, metalness: 0.02 });
  const glansMat = new THREE.MeshStandardMaterial({ color: 0xd98a92, roughness: 0.42 });
  const prepuceMat = new THREE.MeshPhysicalMaterial({
    color: 0xeeb99c,
    roughness: 0.48,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.85 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x6366f1 });
  const plasticBellMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.15,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
  });
  const sutureMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
  const nerveBlockMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.32 });
  const staplerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.08 });
  const staplerRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.12 });

  // =========================================================================
  // A. SILICONE SURGICAL SKILLS TRAINING PAD (Methods 1-4)
  // =========================================================================
  const trainerGroup = new THREE.Group();
  root.add(trainerGroup);

  // White surgical training board & silicone base pad
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 1.85), trayMat);
  board.position.set(0, -0.45, 0);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.55), padMat);
  pad.position.set(0, -0.32, 0);
  trainerGroup.add(board, pad);

  // Anatomical Silicone Trainer Model (angled cleanly along +X)
  const modelRoot = new THREE.Group();
  modelRoot.position.set(-0.25, -0.1, 0);
  trainerGroup.add(modelRoot);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.29, 1.05, 28), padMat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.set(-0.15, 0.12, 0);

  const glans = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 22), glansMat);
  glans.scale.set(1.22, 0.94, 0.94);
  glans.position.set(0.54, 0.12, 0);

  const corona = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.032, 12, 28), glansMat);
  corona.rotation.y = Math.PI / 2;
  corona.position.set(0.35, 0.12, 0);

  // Movable/Cuttable Prepuce (Foreskin) Cylinder + Distal Tip
  const prepuceGroup = new THREE.Group();
  const prepuceBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.305, 0.68, 28, 1, true), prepuceMat);
  prepuceBody.rotation.z = -Math.PI / 2;
  prepuceBody.position.set(0.64, 0.12, 0);
  const prepuceRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 12, 24), prepuceMat);
  prepuceRim.rotation.y = Math.PI / 2;
  prepuceRim.position.set(0.96, 0.12, 0);
  prepuceGroup.add(prepuceBody, prepuceRim);

  modelRoot.add(shaft, glans, corona, prepuceGroup);

  // --- Stage 1 Visual: Dorsal Penile Nerve Block (10 & 2 o'clock Anesthesia) ---
  const dpnbGroup = new THREE.Group();
  [-0.14, 0.14].forEach((z) => {
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), nerveBlockMat);
    aura.position.set(-0.45, 0.36, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.55, 8), steelMat);
    needle.position.set(-0.45, 0.68, z * 1.4);
    needle.rotation.x = -Math.sign(z) * 0.25;
    dpnbGroup.add(aura, needle);
  });
  dpnbGroup.visible = false;
  modelRoot.add(dpnbGroup);

  // --- Helper to build Stainless Steel Surgical Forceps ---
  function makeForceps(len = 1.05) {
    const g = new THREE.Group();
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.024, 0.032), steelMat);
    blade1.position.set(len * 0.5, 0.016, 0);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.024, 0.032), steelMat);
    blade2.position.set(len * 0.5, -0.016, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16), steelMat);
    r1.position.set(len + 0.08, 0.08, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16), steelMat);
    r2.position.set(len + 0.08, -0.08, 0);
    g.add(blade1, blade2, r1, r2);
    return g;
  }

  // --- METHOD 1: FORCEPS-GUIDED ---
  const forcepsGroup = new THREE.Group();
  const guideClamp = makeForceps(1.1);
  guideClamp.position.set(0.86, 0.12, -0.45);
  guideClamp.rotation.y = -Math.PI / 2;
  guideClamp.rotation.z = 0.22; // angled slightly parallel to corona to protect frenulum!

  const tractionForceps = makeForceps(0.85);
  tractionForceps.position.set(1.0, 0.12, 0.0);

  const guideLine = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.014, 8, 28), inkMat);
  guideLine.rotation.y = Math.PI / 2;
  guideLine.rotation.z = 0.22;
  guideLine.position.set(0.87, 0.12, 0);

  forcepsGroup.add(guideClamp, tractionForceps, guideLine);
  modelRoot.add(forcepsGroup);

  // --- METHOD 2: SLEEVE RESECTION ---
  const sleeveGroup = new THREE.Group();
  const outerMark = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.014, 8, 28), inkMat);
  outerMark.rotation.y = Math.PI / 2;
  outerMark.position.set(0.34, 0.12, 0);
  const innerMark = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.014, 8, 28), inkMat);
  innerMark.rotation.y = Math.PI / 2;
  innerMark.position.set(0.68, 0.12, 0);

  // #15 Surgical Scalpel
  const scalpel = new THREE.Group();
  const scalpelHandle = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.045, 0.022), steelMat);
  scalpelHandle.position.set(0.42, 0, 0);
  const scalpelBlade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 4), steelMat);
  scalpelBlade.rotation.z = Math.PI / 2;
  scalpelBlade.scale.set(0.8, 1, 0.18);
  scalpelBlade.position.set(-0.04, -0.01, 0);
  scalpel.add(scalpelHandle, scalpelBlade);
  scalpel.position.set(0.45, 0.48, 0.1);
  scalpel.rotation.z = 0.55;

  sleeveGroup.add(outerMark, innerMark, scalpel);
  modelRoot.add(sleeveGroup);

  // --- METHOD 3: DORSAL SLIT ---
  const dorsalGroup = new THREE.Group();
  const f10 = makeForceps(0.85);
  f10.position.set(0.92, 0.24, 0.16);
  f10.rotation.y = -0.35;
  const f2 = makeForceps(0.85);
  f2.position.set(0.92, 0.24, -0.16);
  f2.rotation.y = 0.35;

  // Surgical Scissors advancing along 12 o'clock dorsal line
  const scissors = makeForceps(0.95);
  scissors.position.set(0.52, 0.44, 0);
  scissors.rotation.z = 0.25;

  const slitLine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.025, 0.025), inkMat);
  slitLine.position.set(0.68, 0.41, 0);

  dorsalGroup.add(f10, f2, scissors, slitLine);
  modelRoot.add(dorsalGroup);

  // --- METHOD 4: PLASTIBELL RING CLAMP ---
  const plastibellGroup = new THREE.Group();
  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65),
    plasticBellMat
  );
  bellDome.rotation.z = -Math.PI / 2;
  bellDome.position.set(0.56, 0.12, 0);
  const bellGroove = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 10, 28), plasticBellMat);
  bellGroove.rotation.y = Math.PI / 2;
  bellGroove.position.set(0.45, 0.12, 0);
  const ligatureTie = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 28), sutureMat);
  ligatureTie.rotation.y = Math.PI / 2;
  ligatureTie.position.set(0.45, 0.12, 0);
  plastibellGroup.add(bellDome, bellGroove, ligatureTie);
  modelRoot.add(plastibellGroup);

  // --- Stage 3 Visual: Interrupted Absorbable Sutures (Vicryl Rapide) ---
  const sutureGroup = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.016), sutureMat);
    st.position.set(0.30, 0.12 + Math.cos(a) * 0.285, Math.sin(a) * 0.285);
    st.rotation.x = a;
    sutureGroup.add(st);
  }
  sutureGroup.visible = false;
  modelRoot.add(sutureGroup);

  // =========================================================================
  // B. METHOD 5: DISPOSABLE CIRCULAR STAPLER (ZSR — Reference Image 11!)
  // =========================================================================
  const staplerGroup = new THREE.Group();
  staplerGroup.visible = false;
  root.add(staplerGroup);

  // Tilt stapler slightly like the reference clinical diagram
  const staplerBody = new THREE.Group();
  staplerBody.rotation.z = 0.42;
  staplerBody.position.set(0, -0.05, 0);
  staplerGroup.add(staplerBody);

  // 1. Host Shell / Main Cylinder Body (White medical ABS)
  const hostShell = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.85, 28), staplerWhiteMat);
  hostShell.position.set(0, 0.42, 0);

  // 2. Outer Bell Rim & Protective Cap (Red)
  const outerBellRim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.37, 0.11, 28), staplerRedMat);
  outerBellRim.position.set(0, 0.86, 0);

  // 3. Inner Bell (Stainless steel glans shield seated inside outer bell!)
  const innerBell = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.22, 24), steelMat);
  innerBell.position.set(0, 0.94, 0);

  // 4. Internal Circular Blade & Titanium Staple Ring (Visible glowing metallic ring)
  const circularBlade = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.022, 10, 32), steelMat);
  circularBlade.rotation.x = Math.PI / 2;
  circularBlade.position.set(0, 0.92, 0);

  // 5. Metallic Neck & Red Safety Latch
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 20), steelMat);
  neck.position.set(0, -0.1, 0);
  const safetyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 20), staplerRedMat);
  safetyCap.position.set(0, -0.32, 0);

  // 6. Bottom Adjusting Knob (rotates to seat inner bell tightly!)
  const adjKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.44, 18), staplerWhiteMat);
  adjKnob.position.set(0, -0.66, 0);

  // 7. Twin Pivoting Ergonomic Handles (squeeze together when firing!)
  const handleLeftPivot = new THREE.Group();
  handleLeftPivot.position.set(-0.22, -0.12, 0);
  const hLeft = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.95, 0.12), staplerWhiteMat);
  hLeft.position.set(-0.18, -0.45, 0);
  hLeft.rotation.z = -0.36;
  handleLeftPivot.add(hLeft);

  const handleRightPivot = new THREE.Group();
  handleRightPivot.position.set(0.22, -0.12, 0);
  const hRight = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.95, 0.12), staplerWhiteMat);
  hRight.position.set(0.18, -0.45, 0);
  hRight.rotation.z = 0.36;
  handleRightPivot.add(hRight);

  staplerBody.add(
    hostShell,
    outerBellRim,
    innerBell,
    circularBlade,
    neck,
    safetyCap,
    adjKnob,
    handleLeftPivot,
    handleRightPivot
  );

  // === STATE & ANIMATION LOGIC ===
  let targetPrepuceScale = 1.0;
  let targetPrepuceOpacity = 0.96;

  const refreshVisibility = () => {
    const isStapler = state.method === 'stapler_zsr';
    trainerGroup.visible = !isStapler;
    staplerGroup.visible = isStapler;

    dpnbGroup.visible = !isStapler && state.stage === 1;
    forcepsGroup.visible = !isStapler && state.method === 'forceps_guided' && state.stage === 2;
    sleeveGroup.visible = !isStapler && state.method === 'sleeve_resection' && state.stage === 2;
    dorsalGroup.visible = !isStapler && state.method === 'dorsal_slit' && state.stage === 2;
    plastibellGroup.visible = !isStapler && state.method === 'plastibell' && (state.stage === 2 || state.stage === 3);
    sutureGroup.visible = !isStapler && state.method !== 'plastibell' && state.stage === 3;

    if (state.stage <= 1) {
      targetPrepuceScale = 1.0;
      targetPrepuceOpacity = 0.96;
    } else if (state.stage === 2) {
      targetPrepuceScale = state.method === 'dorsal_slit' ? 0.65 : 0.85;
      targetPrepuceOpacity = 0.78;
    } else {
      targetPrepuceScale = 0.02;
      targetPrepuceOpacity = 0.0;
    }
  };

  refreshVisibility();

  const setParams = (params) => {
    if (params.method) state.method = params.method;
    if (typeof params.stage === 'number') state.stage = params.stage;
    if (params.fireStapler) {
      state.firing = true;
      state.fireProgress = 0;
    }
    refreshVisibility();
  };

  const update = (time, dt) => {
    const k = Math.min(1, dt * 6);
    prepuceGroup.scale.x = THREE.MathUtils.lerp(prepuceGroup.scale.x, targetPrepuceScale, k);
    prepuceMat.opacity = THREE.MathUtils.lerp(prepuceMat.opacity, targetPrepuceOpacity, k);
    prepuceGroup.visible = prepuceMat.opacity > 0.03;

    // Gentle surgical demonstration motion
    if (sleeveGroup.visible) {
      scalpel.position.z = Math.sin(time * 2.2) * 0.24;
    }
    if (dorsalGroup.visible) {
      scissors.position.x = 0.56 - Math.abs(Math.sin(time * 1.8)) * 0.14;
    }
    if (staplerGroup.visible) {
      if (state.firing) {
        state.fireProgress += dt * 0.65;
        const p = Math.min(1, state.fireProgress);
        const squeeze = p < 0.5 ? p * 2 : (1 - p) * 2;
        handleLeftPivot.rotation.z = squeeze * 0.34;
        handleRightPivot.rotation.z = -squeeze * 0.34;
        innerBell.position.y = 0.94 - squeeze * 0.1;
        adjKnob.rotation.y = p * Math.PI * 3;
        if (state.fireProgress >= 1) state.firing = false;
      } else {
        staplerBody.rotation.y = Math.sin(time * 0.55) * 0.38;
      }
    }
  };

  const getTelemetry = () => ({ method: state.method, stage: state.stage });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.45, 1.45, 2.7], target: [0.15, 0.0, 0] },
  };
}
