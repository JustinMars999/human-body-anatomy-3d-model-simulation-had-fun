import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

/**
 * Step-by-Step Animated & Fully Labeled Hospital Surgical Circumcision Trainer
 * Includes clickable 3D labels on EVERY anatomical structure, instrument, and ZSR Stapler part,
 * plus an automatic "▶ Play Full Step-by-Step Walkthrough" (Stages 0 → 1 → 2 → 3 → 4)!
 */
export function buildSurgicalCircumcisionLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'SurgicalCircumcisionRoot';

  const state = {
    method: 'forceps_guided', // 'forceps_guided' | 'sleeve_resection' | 'dorsal_slit' | 'plastibell' | 'stapler_zsr'
    stage: 0, // 0=Pre-Op Intact, 1=DPNB Anesthesia, 2=Active Technique, 3=Closure/Stapling/Ring, 4=Post-Op Healed
    walkthroughPlaying: false,
    walkthroughTimer: 0,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  const trayMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xf0c2a8, roughness: 0.52 });
  const glansMat = new THREE.MeshStandardMaterial({ color: 0xd98a92, roughness: 0.42 });
  const prepuceMat = new THREE.MeshPhysicalMaterial({ color: 0xeeb99c, roughness: 0.48, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.22, metalness: 0.85 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x6366f1 });
  const bellMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.15, transparent: true, opacity: 0.76 });
  const sutureMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
  const blockMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.34 });
  const stWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.08 });
  const stRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.12 });

  // =========================================================================
  // A. SILICONE SURGICAL SKILLS TRAINER PAD (Methods 1-4)
  // =========================================================================
  const trainerGroup = new THREE.Group();
  root.add(trainerGroup);

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.9), trayMat);
  board.position.set(0, -0.45, 0);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 1.55), padMat);
  pad.position.set(0, -0.32, 0);
  trainerGroup.add(board, pad);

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

  const prepuceGroup = new THREE.Group();
  const prepBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.305, 0.68, 28, 1, true), prepuceMat);
  prepBody.rotation.z = -Math.PI / 2;
  prepBody.position.set(0.64, 0.12, 0);
  const prepRim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.045, 12, 24), prepuceMat);
  prepRim.rotation.y = Math.PI / 2;
  prepRim.position.set(0.96, 0.12, 0);
  prepuceGroup.add(prepBody, prepRim);

  modelRoot.add(shaft, glans, corona, prepuceGroup);

  // Core Anatomical 3D Labels (always helpful!)
  addPin(modelRoot, 'Shaft Skin', [-0.35, 0.44, 0.0], '#94a3b8', 'Intact proximal shaft skin preserved during circumcision.');
  addPin(modelRoot, 'Corona (Landmark)', [0.35, 0.44, 0.12], '#ec4899', 'Coronal sulcus ridge — surgical marking guide for symmetrical resection (~5 mm mucosal cuff left intact).');
  addPin(modelRoot, 'Glans (Always Protected!)', [0.62, -0.22, 0.18], '#e11d48', 'Distal glans must be carefully palpated & shielded before any clamp, slit, or blade incision.');
  const pinPrepuce = addPin(prepuceGroup, 'Prepuce (Foreskin)', [0.85, 0.44, -0.06], '#d97706', 'Double-layered fold of skin covering the glans prior to surgical excision.');

  // Stage 1: DPNB Local Anesthesia at 10 & 2 o'clock
  const dpnbGroup = new THREE.Group();
  [-0.14, 0.14].forEach((z) => {
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), blockMat);
    aura.position.set(-0.45, 0.36, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.55, 8), steelMat);
    needle.position.set(-0.45, 0.68, z * 1.4);
    needle.rotation.x = -Math.sign(z) * 0.25;
    dpnbGroup.add(aura, needle);
  });
  addPin(dpnbGroup, 'DPNB Block (10 & 2 o\'clock — Plain Lidocaine!)', [-0.45, 0.96, 0], '#06b6d4', 'Dorsal Penile Nerve Block using PLAIN 1% Lidocaine (NEVER with adrenaline/epinephrine due to end-artery necrosis risk!).');
  modelRoot.add(dpnbGroup);

  function makeForceps(len = 1.0) {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.024, 0.032), steelMat);
    b1.position.set(len * 0.5, 0.016, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.024, 0.032), steelMat);
    b2.position.set(len * 0.5, -0.016, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 16), steelMat);
    r1.position.set(len + 0.08, 0.075, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 16), steelMat);
    r2.position.set(len + 0.08, -0.075, 0);
    g.add(b1, b2, r1, r2);
    return g;
  }

  // Method 1: Forceps-Guided
  const forcepsGroup = new THREE.Group();
  const guideClamp = makeForceps(1.05);
  guideClamp.position.set(0.86, 0.12, -0.45);
  guideClamp.rotation.y = -Math.PI / 2;
  guideClamp.rotation.z = 0.22;
  const tracF = makeForceps(0.82);
  tracF.position.set(1.0, 0.12, 0);
  const gLine = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 8, 28), inkMat);
  gLine.rotation.y = Math.PI / 2;
  gLine.rotation.z = 0.22;
  gLine.position.set(0.87, 0.12, 0);
  forcepsGroup.add(guideClamp, tracF, gLine);
  addPin(forcepsGroup, 'Angled Kocher Clamp (Distal to Glans)', [0.92, 0.56, -0.2], '#6366f1', 'Clamped obliquely parallel to corona AFTER palpating glans safely behind the jaws; scalpel cuts cleanly along distal edge.');
  modelRoot.add(forcepsGroup);

  // Method 2: Sleeve Resection
  const sleeveGroup = new THREE.Group();
  const outerM = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.015, 8, 28), inkMat);
  outerM.rotation.y = Math.PI / 2;
  outerM.position.set(0.34, 0.12, 0);
  const innerM = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.015, 8, 28), inkMat);
  innerM.rotation.y = Math.PI / 2;
  innerM.position.set(0.68, 0.12, 0);
  const scalpel = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.042, 0.022), steelMat);
  sh.position.set(0.38, 0, 0);
  const sb = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.2, 4), steelMat);
  sb.rotation.z = Math.PI / 2;
  sb.scale.set(0.8, 1, 0.18);
  scalpel.add(sh, sb);
  scalpel.position.set(0.45, 0.48, 0.1);
  scalpel.rotation.z = 0.55;
  sleeveGroup.add(outerM, innerM, scalpel);
  addPin(sleeveGroup, '#15 Scalpel & Dual Sleeve Markings', [0.52, 0.72, 0.1], '#6366f1', 'Two circumferential skin markings allow precise sleeve excision under direct vision with minimal risk to glans.');
  modelRoot.add(sleeveGroup);

  // Method 3: Dorsal Slit
  const dorsalGroup = new THREE.Group();
  const f10 = makeForceps(0.82);
  f10.position.set(0.92, 0.24, 0.16);
  f10.rotation.y = -0.35;
  const f2 = makeForceps(0.82);
  f2.position.set(0.92, 0.24, -0.16);
  f2.rotation.y = 0.35;
  const scissors = makeForceps(0.9);
  scissors.position.set(0.52, 0.44, 0);
  scissors.rotation.z = 0.25;
  const slitLine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.025, 0.025), inkMat);
  slitLine.position.set(0.68, 0.41, 0);
  dorsalGroup.add(f10, f2, scissors, slitLine);
  addPin(dorsalGroup, '12 o\'clock Dorsal Slit Scissors', [0.75, 0.7, 0], '#6366f1', 'Blunt blade advances safely between glans & prepuce at 12 o\'clock (confirm NOT in urethra!) to open tight phimosis before circumferential trim.');
  modelRoot.add(dorsalGroup);

  // Method 4: Plastibell Ring Clamp
  const plastiGroup = new THREE.Group();
  const pBell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65), bellMat);
  pBell.rotation.z = -Math.PI / 2;
  pBell.position.set(0.56, 0.12, 0);
  const pGroove = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.028, 10, 28), bellMat);
  pGroove.rotation.y = Math.PI / 2;
  pGroove.position.set(0.45, 0.12, 0);
  const pTie = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 28), sutureMat);
  pTie.rotation.y = Math.PI / 2;
  pTie.position.set(0.45, 0.12, 0);
  plastiGroup.add(pBell, pGroove, pTie);
  addPin(plastiGroup, 'Plastibell Protective Bell & Silk Ligature', [0.48, 0.56, 0.12], '#0284c7', 'Bell shields the glans while tight silk tie cuts blood supply to excess foreskin — zero stitches; ring falls off naturally in 7–10 days.');
  modelRoot.add(plastiGroup);

  // Stage 3: Absorbable Sutures
  const sutureGroup = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.016, 0.016), sutureMat);
    st.position.set(0.3, 0.12 + Math.cos(a) * 0.285, Math.sin(a) * 0.285);
    st.rotation.x = a;
    sutureGroup.add(st);
  }
  addPin(sutureGroup, '4-0 Vicryl Rapide Absorbable Sutures', [0.3, 0.56, 0.05], '#16a34a', 'Self-dissolving sutures approximate outer skin to mucosal cuff with special attention to the 6 o\'clock frenular mattress stitch.');
  modelRoot.add(sutureGroup);

  // =========================================================================
  // B. METHOD 5: DISPOSABLE CIRCULAR STAPLER (ZSR — PROPERLY FRAMED + LABELED!)
  // =========================================================================
  const staplerGroup = new THREE.Group();
  staplerGroup.visible = false;
  root.add(staplerGroup);

  const stBody = new THREE.Group();
  stBody.scale.setScalar(0.85);
  stBody.rotation.z = 0.26;
  stBody.position.set(0, -0.05, 0);
  staplerGroup.add(stBody);

  const hostShell = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.23, 0.82, 28), stWhite);
  hostShell.position.set(0, 0.4, 0);
  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.35, 0.11, 28), stRed);
  outerRim.position.set(0, 0.82, 0);
  const innerBell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.26, 24), steelMat);
  innerBell.position.set(0, 0.96, 0);
  const bladeRing = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.022, 10, 32), steelMat);
  bladeRing.rotation.x = Math.PI / 2;
  bladeRing.position.set(0, 0.88, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 20), steelMat);
  neck.position.set(0, -0.1, 0);
  const safetyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.2, 20), stRed);
  safetyCap.position.set(0, -0.3, 0);
  const adjKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.26, 0.42, 18), stWhite);
  adjKnob.position.set(0, -0.62, 0);

  const hLPivot = new THREE.Group();
  hLPivot.position.set(-0.2, -0.1, 0);
  const hL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.11), stWhite);
  hL.position.set(-0.18, -0.42, 0);
  hL.rotation.z = -0.34;
  hLPivot.add(hL);

  const hRPivot = new THREE.Group();
  hRPivot.position.set(0.2, -0.1, 0);
  const hR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.11), stWhite);
  hR.position.set(0.18, -0.42, 0);
  hR.rotation.z = 0.34;
  hRPivot.add(hR);

  stBody.add(hostShell, outerRim, innerBell, bladeRing, neck, safetyCap, adjKnob, hLPivot, hRPivot);

  // EVERY ZSR Stapler Part Labeled in 3D (matching Reference Image 11!)
  addPin(stBody, 'Inner Bell (Glans Shield)', [-0.26, 1.06, 0.15], '#0284c7', 'Placed inside foreskin directly over the glans to shield it completely during circular blade firing.');
  addPin(stBody, 'Outer Bell & Circular Blade', [-0.46, 0.82, 0.15], '#dc2626', 'Houses the sterile stainless circular blade & titanium micro-staple ring that cut and seal tissue in one squeeze.');
  addPin(stBody, 'Host Shell / Body', [0.42, 0.45, 0.15], '#64748b', 'Main sterile outer body aligning the inner bell stem and circular firing chamber.');
  addPin(stBody, 'Red Protective Safety Cap', [-0.32, -0.3, 0.18], '#dc2626', 'Safety interlock preventing accidental firing — removed ONLY after tightening the adjusting knob and verifying alignment.');
  addPin(stBody, 'Twin Ergonomic Handles', [0.54, -0.52, 0.15], '#0284c7', 'Squeezed firmly together for 30 seconds to fire circular blade + hemostatic micro-staples cleanly.');
  addPin(stBody, 'Adjusting Knob', [0.0, -0.92, 0.15], '#eab308', 'Rotated clockwise until flush to seat the inner bell snugly against the circular blade before firing.');

  const STAGE_TEXTS = {
    0: 'Stage 0 · Pre-Op (Intact): Sterile scrub with Chlorhexidine; prepuce covers glans; adhesions gently checked.',
    1: 'Stage 1 · Anesthesia (DPNB): Plain 1% Lidocaine injected at 10 & 2 o\'clock (NO adrenaline!). Area is numb.',
    2: 'Stage 2 · Active Surgical Technique: Instrument/Clamp shields glans and performs controlled foreskin resection.',
    3: 'Stage 3 · Closure / Hemostasis: Bleeding checked (frenular artery at 6 o\'clock); absorbable sutures or ring applied.',
    4: 'Stage 4 · Post-Op Healed (7–14 Days): Clean symmetrical margin behind corona; glans uncovered; sutures dissolved.',
  };

  const STAPLER_TEXTS = {
    0: 'ZSR Step 1 · Glans Sizing & DPNB Anesthesia: Measure glans diameter and pick matching sterile ZSR stapler.',
    1: 'ZSR Step 2 · Seat Inner Bell: Metallic Inner Bell slides over glans as a rigid shield; foreskin tied to center rod.',
    2: 'ZSR Step 3 · Tighten Adjusting Knob: Seat Host Shell over rod and twist bottom Adjusting Knob until flush.',
    3: 'ZSR Step 4 · Remove Red Safety Cap & Squeeze Handles: Circular blade cuts & titanium staples seal in < 30s!',
    4: 'ZSR Step 5 · Post-Op Healing: Silicone staple ring detaches naturally in 10–14 days with minimal bleeding.',
  };

  let targetPrepScale = 1.0;
  let targetPrepOpacity = 0.95;

  const refreshVisibility = () => {
    const isSt = state.method === 'stapler_zsr';
    trainerGroup.visible = !isSt;
    staplerGroup.visible = isSt;

    dpnbGroup.visible = !isSt && state.stage === 1;
    forcepsGroup.visible = !isSt && state.method === 'forceps_guided' && state.stage === 2;
    sleeveGroup.visible = !isSt && state.method === 'sleeve_resection' && state.stage === 2;
    dorsalGroup.visible = !isSt && state.method === 'dorsal_slit' && state.stage === 2;
    plastiGroup.visible = !isSt && state.method === 'plastibell' && (state.stage === 2 || state.stage === 3);
    sutureGroup.visible = !isSt && state.method !== 'plastibell' && state.stage === 3;

    if (state.stage <= 1) {
      targetPrepScale = 1.0;
      targetPrepOpacity = 0.95;
    } else if (state.stage === 2) {
      targetPrepScale = state.method === 'dorsal_slit' ? 0.65 : 0.85;
      targetPrepOpacity = 0.78;
    } else {
      targetPrepScale = 0.02;
      targetPrepOpacity = 0.0;
    }
    pinPrepuce.visible = state.stage <= 2;

    // ZSR Stapler stage visuals!
    if (isSt) {
      safetyCap.visible = state.stage < 3;
      innerBell.position.y = state.stage <= 1 ? 1.12 : state.stage === 2 ? 0.96 : 0.86;
      const sq = state.stage >= 3 ? 0.34 : 0;
      hLPivot.rotation.z = sq;
      hRPivot.rotation.z = -sq;
    }
  };

  refreshVisibility();

  const setParams = (params) => {
    if (params.method) state.method = params.method;
    if (typeof params.stage === 'number') state.stage = params.stage;
    if (typeof params.walkthroughPlaying === 'boolean') {
      state.walkthroughPlaying = params.walkthroughPlaying;
      state.walkthroughTimer = 0;
      if (state.walkthroughPlaying) state.stage = 0;
    }
    refreshVisibility();
  };

  const update = (time, dt) => {
    // Auto-step full clinical walkthrough every 2.8 seconds when playing!
    if (state.walkthroughPlaying) {
      state.walkthroughTimer += dt;
      if (state.walkthroughTimer >= 2.8) {
        state.walkthroughTimer = 0;
        if (state.stage < 4) {
          state.stage += 1;
          refreshVisibility();
        } else {
          state.walkthroughPlaying = false;
        }
      }
    }

    const k = Math.min(1, dt * 6);
    prepuceGroup.scale.x = THREE.MathUtils.lerp(prepuceGroup.scale.x, targetPrepScale, k);
    prepuceMat.opacity = THREE.MathUtils.lerp(prepuceMat.opacity, targetPrepOpacity, k);
    prepuceGroup.visible = prepuceMat.opacity > 0.03;

    if (sleeveGroup.visible) scalpel.position.z = Math.sin(time * 2.2) * 0.24;
    if (dorsalGroup.visible) scissors.position.x = 0.56 - Math.abs(Math.sin(time * 1.8)) * 0.14;
    if (staplerGroup.visible && state.stage === 2) adjKnob.rotation.y += dt * 3.0;
  };

  const getTelemetry = () => ({
    method: state.method,
    stage: state.stage,
    walkthroughPlaying: state.walkthroughPlaying,
    bannerText: state.method === 'stapler_zsr' ? STAPLER_TEXTS[state.stage] : STAGE_TEXTS[state.stage],
  });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.35, 1.35, 3.6], target: [0.05, 0.0, 0] },
  };
}
