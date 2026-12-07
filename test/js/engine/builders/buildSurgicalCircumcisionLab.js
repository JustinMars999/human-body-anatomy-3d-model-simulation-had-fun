import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

/**
 * Clinically Accurate, Step-by-Step 3D Surgical Circumcision Trainer (NHS / WHO Standard)
 * All 5 methods are animated directly on the medical silicone anatomical trainer:
 *  1) forceps_guided  - WHO Forceps-Guided (DPNB → Clamp distal to glans + scalpel cut → Removed cuff + 4-0 sutures → Healed)
 *  2) sleeve_resection - Dual-cuff Sleeve Resection (Markings → Circumferential #15 scalpel → Sleeve excised + sutures → Healed)
 *  3) dorsal_slit     - Phimosis Dorsal Slit (10 & 2 o'clock hemostats → 12 o'clock scissors slit → Circumferential trim + sutures → Healed)
 *  4) plastibell      - Plastibell Ring Clamp (Figs 1–4: Intact → Retract/Slit → Seat Bell + Silk Tie → Ring stays on healing → Ring falls off)
 *  5) stapler_zsr     - ZSR Disposable Circular Stapler MOUNTED directly on the anatomical trainer!
 *                       (Sizing → Insert Inner Bell over glans → Slide Host Shell & twist Adjusting Knob → Remove Safety Cap & Squeeze Handles → Withdraw stapler leaving silicone staple ring!)
 */
export function buildSurgicalCircumcisionLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'SurgicalCircumcisionRoot';

  const state = {
    method: 'forceps_guided',
    stage: 0, // 0, 1, 2, 3, 4
    walkthroughPlaying: false,
    walkthroughTimer: 0,
    stageElapsed: 0,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // Procedural micro-textured medical skin & woven sterile OR drape textures (0 KB disk footprint!)
  function makeSkinTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#ecc0a6');
    grad.addColorStop(0.5, '#e6b498');
    grad.addColorStop(1, '#e1ae91');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const a = 0.03 + Math.random() * 0.04;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(180,105,82,${a})` : `rgba(255,236,224,${a})`;
      ctx.fillRect(x, y, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeDrapeTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 128; i += 4) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    return tex;
  }

  const skinTex = makeSkinTexture();
  const drapeTex = makeDrapeTexture();

  // Clinical Studio PBR Materials
  const trayMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.72 });
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, map: drapeTex, roughness: 0.82, metalness: 0.02 });
  const drapeBorderMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.72 });
  const padMat = new THREE.MeshPhysicalMaterial({ color: 0xebbda2, map: skinTex, roughness: 0.46, clearcoat: 0.1, clearcoatRoughness: 0.55 });
  const glansMat = new THREE.MeshPhysicalMaterial({ color: 0xd68992, map: skinTex, roughness: 0.36, clearcoat: 0.22, clearcoatRoughness: 0.38 });
  const cuffMat = new THREE.MeshPhysicalMaterial({ color: 0xdfa0a2, map: skinTex, roughness: 0.4, clearcoat: 0.14 });
  const prepuceMat = new THREE.MeshPhysicalMaterial({ color: 0xe9b99c, map: skinTex, roughness: 0.45, clearcoat: 0.1, transparent: true, opacity: 0.96, side: THREE.DoubleSide });
  const excisedMat = new THREE.MeshPhysicalMaterial({ color: 0xe3a98d, map: skinTex, roughness: 0.5, transparent: true, opacity: 0.86, side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.88 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x6366f1 });
  const bellMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.12, clearcoat: 0.35, transparent: true, opacity: 0.76 });
  const sutureMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.38 });
  const blockMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.34 });
  const stWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.28, metalness: 0.06 });
  const stRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.26, clearcoat: 0.22, metalness: 0.1 });
  const siliconeRingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });

  // =========================================================================
  // STERILE FENESTRATED OR SURGICAL FIELD & ANATOMICAL SKILLS TRAINER
  // =========================================================================
  // Rounded Stainless-Steel OR Surgical Tray (replaces sharp gray slab!)
  const trayShape = new THREE.Shape();
  const tw = 1.48, td = 1.02, cr = 0.22;
  trayShape.moveTo(-tw + cr, -td);
  trayShape.lineTo(tw - cr, -td);
  trayShape.quadraticCurveTo(tw, -td, tw, -td + cr);
  trayShape.lineTo(tw, td - cr);
  trayShape.quadraticCurveTo(tw, td, tw - cr, td);
  trayShape.lineTo(-tw + cr, td);
  trayShape.quadraticCurveTo(-tw, td, -tw, td - cr);
  trayShape.lineTo(-tw, -td + cr);
  trayShape.quadraticCurveTo(-tw, -td, -tw + cr, -td);
  const board = new THREE.Mesh(
    new THREE.ExtrudeGeometry(trayShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4 }),
    trayMat
  );
  board.rotation.x = Math.PI / 2;
  board.position.set(0.15, -0.34, 0);

  // Softly Sculpted Sterile Teal-Green OR Surgical Drape (replaces boxy tan slab!)
  const drapeGeo = new THREE.CylinderGeometry(1.36, 1.48, 0.16, 40);
  const pad = new THREE.Mesh(drapeGeo, drapeMat);
  pad.scale.set(1.06, 0.72, 0.74);
  pad.position.set(0.15, -0.27, 0);

  // Clean Sterile Fenestration Collar (where anatomical trainer emerges cleanly through OR drape)
  const fenRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 12, 32), drapeBorderMat);
  fenRing.rotation.y = Math.PI / 2;
  fenRing.position.set(-1.12, 0.02, 0);

  root.add(board, pad, fenRing);

  const modelRoot = new THREE.Group();
  modelRoot.position.set(-0.55, -0.1, 0);
  root.add(modelRoot);

  // Continuous Organic Sculpted Clinical Trainer Shaft + Subtle Coronal Sulcus + Natural Glans (NO harsh rubber-band torus!)
  const shaftLathePts = [
    new THREE.Vector2(0.305, -0.68),
    new THREE.Vector2(0.285, -0.42),
    new THREE.Vector2(0.268, -0.05),
    new THREE.Vector2(0.258, 0.24),
    new THREE.Vector2(0.254, 0.28),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftLathePts, 36), padMat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.set(0, 0.12, 0);
  shaft.userData.anatomyLabel = 'Shaft Skin & Dartos/Buck’s Fascia (Preserved Proximal Tissue)';

  const cuffLathePts = [
    new THREE.Vector2(0.254, 0.27),
    new THREE.Vector2(0.250, 0.33),
    new THREE.Vector2(0.256, 0.37),
  ];
  const mucosalCuff = new THREE.Mesh(new THREE.LatheGeometry(cuffLathePts, 36), cuffMat);
  mucosalCuff.rotation.z = -Math.PI / 2;
  mucosalCuff.position.set(0, 0.12, 0);
  mucosalCuff.userData.anatomyLabel = 'Inner Mucosal Cuff (5 mm Landmark Below Corona)';

  // Smooth Continuous Anatomical Corona & Glans Dome (single organic LatheGeometry!)
  const glansLathePts = [
    new THREE.Vector2(0.255, 0.365),
    new THREE.Vector2(0.286, 0.415), // natural rounded coronal ridge (blends organically!)
    new THREE.Vector2(0.284, 0.50),
    new THREE.Vector2(0.252, 0.64),
    new THREE.Vector2(0.185, 0.77),
    new THREE.Vector2(0.095, 0.86),
    new THREE.Vector2(0.015, 0.89),
  ];
  const glans = new THREE.Mesh(new THREE.LatheGeometry(glansLathePts, 36), glansMat);
  glans.rotation.z = -Math.PI / 2;
  glans.position.set(0, 0.12, 0);
  glans.userData.anatomyLabel = 'Glans Penis & Corona (Protected Throughout Procedure)';
  const corona = new THREE.Group(); // preserved variable reference for clean compatibility

  // Intact Smooth Tapered Prepuce (continuous smooth sleeve with realistic folded tip!)
  const prepuceGroup = new THREE.Group();
  prepuceGroup.userData.anatomyLabel = 'Prepuce / Foreskin (Outer Skin + Inner Mucosa)';
  const prepLathePts = [
    new THREE.Vector2(0.262, 0.24),
    new THREE.Vector2(0.292, 0.42),
    new THREE.Vector2(0.294, 0.66),
    new THREE.Vector2(0.250, 0.86),
    new THREE.Vector2(0.172, 1.00),
    new THREE.Vector2(0.118, 1.05),
    new THREE.Vector2(0.105, 1.01),
  ];
  const prepBody = new THREE.Mesh(new THREE.LatheGeometry(prepLathePts, 36), prepuceMat);
  prepBody.rotation.z = -Math.PI / 2;
  prepBody.position.set(0, 0.12, 0);
  prepuceGroup.add(prepBody);

  // Excised Foreskin Cuff (visibly lifts off & away when cut so students SEE what was removed!)
  const excisedRing = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.285, 0.34, 24, 1, true), excisedMat);
  excisedRing.rotation.z = -Math.PI / 2;
  excisedRing.position.set(0.95, 0.12, 0);
  excisedRing.visible = false;
  excisedRing.userData.anatomyLabel = 'Excised Prepuce / Foreskin Cuff';

  modelRoot.add(shaft, mucosalCuff, corona, glans, prepuceGroup, excisedRing);

  // Core Anatomical Pins
  addPin(modelRoot, 'Shaft Skin', [-0.42, 0.44, 0], '#94a3b8', 'Intact proximal shaft skin preserved during circumcision.');
  addPin(modelRoot, 'Corona & 5mm Mucosal Cuff', [0.35, 0.44, 0.14], '#ec4899', 'Surgical landmark: leaving ~5 mm of inner mucosal cuff behind the corona allows tension-free closure.');
  addPin(modelRoot, 'Glans (Protected)', [0.64, -0.22, 0.16], '#e11d48', 'Must always be palpated or shielded by a bell/clamp before any incision.');
  const pinPrepuce = addPin(prepuceGroup, 'Prepuce (Foreskin)', [0.88, 0.44, -0.06], '#d97706', 'Double-layered fold of skin covering the glans prior to resection.');

  // --- HELPER: Stainless Steel Forceps & #15 Scalpel ---
  function makeForceps(len = 0.95) {
    const g = new THREE.Group();
    g.userData.anatomyLabel = 'Surgical Traction Forceps / Kocher Clamp';
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.022, 0.03), steelMat);
    b1.position.set(len * 0.5, 0.015, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.022, 0.03), steelMat);
    b2.position.set(len * 0.5, -0.015, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 16), steelMat);
    r1.position.set(len + 0.075, 0.072, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 8, 16), steelMat);
    r2.position.set(len + 0.075, -0.072, 0);
    g.add(b1, b2, r1, r2);
    return g;
  }

  function makeScalpel() {
    const g = new THREE.Group();
    g.userData.anatomyLabel = '#15 Surgical Scalpel Blade';
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.02), steelMat);
    handle.position.set(0.38, 0, 0);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.19, 4), steelMat);
    blade.rotation.z = Math.PI / 2;
    blade.scale.set(0.8, 1, 0.18);
    g.add(handle, blade);
    return g;
  }

  // --- STAGE 1 SHARED: DPNB ANESTHESIA AT 10 & 2 O'CLOCK ---
  const dpnbGroup = new THREE.Group();
  dpnbGroup.userData.anatomyLabel = 'Dorsal Penile Nerve Block (10 & 2 o’clock — Plain 1% Lidocaine)';
  [-0.14, 0.14].forEach((z) => {
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), blockMat);
    aura.position.set(-0.46, 0.35, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.007, 0.52, 8), steelMat);
    needle.position.set(-0.46, 0.66, z * 1.35);
    needle.rotation.x = -Math.sign(z) * 0.25;
    dpnbGroup.add(aura, needle);
  });
  addPin(dpnbGroup, 'DPNB (10 & 2 o\'clock — Plain 1% Lidocaine!)', [-0.46, 0.94, 0], '#06b6d4', 'Dorsal Penile Nerve Block using PLAIN 1% Lidocaine WITHOUT adrenaline/epinephrine (prevents ischemia!).');
  modelRoot.add(dpnbGroup);

  // --- STAGE 3 SHARED: 4-0 ABSORBABLE SUTURES ---
  const sutureGroup = new THREE.Group();
  sutureGroup.userData.anatomyLabel = '4-0 Vicryl Rapide Absorbable Sutures';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.015), sutureMat);
    st.position.set(0.3, 0.12 + Math.cos(a) * 0.275, Math.sin(a) * 0.275);
    st.rotation.x = a;
    sutureGroup.add(st);
  }
  addPin(sutureGroup, '4-0 Vicryl Rapide Dissolvable Stitches', [0.3, 0.55, 0.05], '#16a34a', 'Interrupted absorbable sutures join outer shaft skin to the 5 mm mucosal cuff (dissolve naturally in 2–4 weeks).');
  modelRoot.add(sutureGroup);

  // =========================================================================
  // METHOD 1: FORCEPS-GUIDED (Exact WHO Manual Technique!)
  // Traction forceps stretch foreskin FORWARD past glans -> Oblique Kocher clamp shields glans ->
  // Vertical #15 scalpel slices flush & PARALLEL down the distal face of the clamp!
  // =========================================================================
  const forcepsGroup = new THREE.Group();

  // 1. Single Continuous Smooth Stretched Foreskin Sleeve (starts seamlessly at shaft x=0.28 -> stretches past glans x=1.42 — ZERO double skin!)
  const stretchedPts = [
    new THREE.Vector2(0.285, 0.28),
    new THREE.Vector2(0.296, 0.52),
    new THREE.Vector2(0.290, 0.76),
    new THREE.Vector2(0.235, 0.94),
    new THREE.Vector2(0.205, 1.06), // pinched snugly through the Kocher clamp!
    new THREE.Vector2(0.185, 1.26),
    new THREE.Vector2(0.165, 1.42), // gripped cleanly by the two distal traction forceps!
  ];
  const pulledCuff = new THREE.Mesh(
    new THREE.LatheGeometry(stretchedPts, 32),
    new THREE.MeshPhysicalMaterial({ color: 0xeeb99c, roughness: 0.48, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
  );
  pulledCuff.rotation.z = -Math.PI / 2;
  pulledCuff.position.set(0, 0.12, 0);

  // 2. Two Distal Traction Hemostat Forceps gripping the exact edge of the pulled-forward foreskin tip (x = 1.42)!
  const tractTop = makeForceps(0.62);
  tractTop.position.set(1.40, 0.27, 0.02);
  tractTop.rotation.z = 0.18;
  const tractBot = makeForceps(0.62);
  tractBot.position.set(1.40, -0.03, -0.02);
  tractBot.rotation.z = -0.18;

  // 3. Oblique Stainless-Steel Kocher Clamp gripping the flattened foreskin safely DISTAL to the glans!
  const guideClamp = new THREE.Group();
  guideClamp.position.set(1.02, 0.12, 0);
  guideClamp.rotation.z = -0.14; // classic oblique angle protecting ventral frenulum!
  const jawFront = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.58, 0.044), steelMat);
  jawFront.position.set(0, 0.02, 0.045);
  const jawBack = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.58, 0.044), steelMat);
  jawBack.position.set(0, 0.02, -0.045);
  const clampPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.11, 12), steelMat);
  clampPivot.rotation.x = Math.PI / 2;
  clampPivot.position.set(0, 0.35, 0);
  const shankL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.42, 10), steelMat);
  shankL.position.set(-0.04, 0.57, 0);
  shankL.rotation.z = 0.1;
  const shankR = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.42, 10), steelMat);
  shankR.position.set(0.04, 0.57, 0);
  shankR.rotation.z = -0.1;
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), steelMat);
  ringL.position.set(-0.075, 0.82, 0);
  const ringR = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 18), steelMat);
  ringR.position.set(0.075, 0.82, 0);
  guideClamp.add(jawFront, jawBack, clampPivot, shankL, shankR, ringL, ringR);

  // 4. Vertical #15 Surgical Scalpel held PARALLEL & FLUSH against the distal face of the Kocher clamp!
  const fgScalpel = new THREE.Group();
  const fgHandle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.52, 0.018), steelMat);
  fgHandle.position.set(0, 0.34, 0);
  const fgBlade = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 4), steelMat);
  fgBlade.rotation.z = Math.PI; // points cleanly straight DOWN parallel to the clamp!
  fgBlade.scale.set(0.75, 1, 0.22);
  fgBlade.position.set(0, 0.02, 0);
  fgScalpel.add(fgHandle, fgBlade);
  fgScalpel.position.set(1.07, 0.36, 0.01);
  fgScalpel.rotation.z = -0.14; // matches Kocher clamp angle flush!

  forcepsGroup.add(pulledCuff, tractTop, tractBot, guideClamp, fgScalpel);
  addPin(forcepsGroup, 'Kocher Clamp + Parallel Distal #15 Scalpel', [1.02, 0.88, 0.08], '#6366f1', 'Glans sits safely proximal behind the oblique Kocher clamp; scalpel slices straight down flush along the distal metal face!');
  addPin(forcepsGroup, 'Traction Forceps Pulling Foreskin Forward', [1.72, 0.38, 0.08], '#0284c7', 'Two artery forceps stretch the foreskin forward past the glans so ONLY excess foreskin sits distal to the clamp.');
  modelRoot.add(forcepsGroup);

  // =========================================================================
  // METHOD 2: SLEEVE RESECTION (Skin-Hugging Dual Ink Marks + Highlighted Sleeve + Smooth Tangential Scalpel!)
  // =========================================================================
  const sleeveGroup = new THREE.Group();
  // Flush surgical marker rings hugging the exact foreskin surface (zero floating hoops!)
  const outerM = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.006, 8, 32), inkMat);
  outerM.rotation.y = Math.PI / 2;
  outerM.position.set(0.36, 0.12, 0);
  const innerM = new THREE.Mesh(new THREE.TorusGeometry(0.294, 0.006, 8, 32), inkMat);
  innerM.rotation.y = Math.PI / 2;
  innerM.position.set(0.64, 0.12, 0);
  // Subtle translucent highlighted band marking the EXACT skin sleeve being resected!
  const sleeveZone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.296, 0.294, 0.28, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  sleeveZone.rotation.z = -Math.PI / 2;
  sleeveZone.position.set(0.50, 0.12, 0);

  // Smooth tangential #15 Scalpel tracing the upper-front coronal incision cleanly (never spinning upside-down!)
  const sleevePivot = new THREE.Group();
  sleevePivot.position.set(0.50, 0.12, 0);
  const slScalpel = makeScalpel();
  slScalpel.position.set(0.14, 0.36, 0.04);
  slScalpel.rotation.z = Math.PI * 0.36;
  sleevePivot.add(slScalpel);
  sleeveGroup.add(outerM, innerM, sleeveZone, sleevePivot);
  addPin(sleeveGroup, '#15 Scalpel Tracing Dual Sleeve Incisions', [0.52, 0.72, 0.1], '#6366f1', 'Two parallel circular skin markings (outer coronal + inner 5 mm cuff) allow direct-vision sleeve excision with maximum glans safety.');
  modelRoot.add(sleeveGroup);

  // =========================================================================
  // METHOD 3: DORSAL SLIT (10 & 2 o'clock Forceps gripping intact tight foreskin + 12 o'clock Scissors cutting real dorsal skin!)
  // =========================================================================
  const dorsalGroup = new THREE.Group();
  const f10 = makeForceps(0.72);
  f10.position.set(0.98, 0.20, 0.14);
  f10.rotation.y = -0.34;
  const f2 = makeForceps(0.72);
  f2.position.set(0.98, 0.20, -0.14);
  f2.rotation.y = 0.34;
  // Scissors positioned right AT the 12 o'clock dorsal foreskin margin (lower blunt blade inside skin, upper blade on top!)
  const scisPivot = new THREE.Group();
  scisPivot.position.set(0.96, 0.34, 0);
  const scisBladeTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.022, 0.025), steelMat);
  scisBladeTop.position.set(-0.22, 0.022, 0);
  const scisBladeBot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.022, 0.025), steelMat);
  scisBladeBot.position.set(-0.22, -0.022, 0);
  const scisHandle1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.022), steelMat);
  scisHandle1.position.set(0.24, 0.06, 0);
  scisHandle1.rotation.z = 0.22;
  const scisHandle2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.022), steelMat);
  scisHandle2.position.set(0.24, -0.06, 0);
  scisHandle2.rotation.z = -0.22;
  const scisRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 8, 16), steelMat);
  scisRing1.position.set(0.52, 0.12, 0);
  const scisRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 8, 16), steelMat);
  scisRing2.position.set(0.52, -0.12, 0);
  scisPivot.add(scisBladeTop, scisBladeBot, scisHandle1, scisHandle2, scisRing1, scisRing2);

  // Flush 12 o'clock dorsal incision ink line hugging the curved top of the foreskin!
  const slitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.44, 0.415, 0),
    new THREE.Vector3(0.72, 0.410, 0),
    new THREE.Vector3(0.98, 0.305, 0),
  ]);
  const slitInk = new THREE.Mesh(new THREE.TubeGeometry(slitCurve, 16, 0.008, 6, false), inkMat);
  dorsalGroup.add(f10, f2, scisPivot, slitInk);
  addPin(dorsalGroup, '12 o\'clock Dorsal Slit Scissors (Avoid Urethra!)', [0.82, 0.72, 0], '#6366f1', 'Blunt lower blade slides between glans & tight dorsal prepuce at 12 o\'clock while 10 & 2 o\'clock hemostats hold the rim steady.');
  modelRoot.add(dorsalGroup);

  // =========================================================================
  // METHOD 4: PLASTIBELL RING CLAMP (Exact Open-Ended Hollow Ring + Groove + Break-Off Paddle Handle!)
  // Glans tip & urethral meatus stay OPEN at the front so urine passes freely; silk ligature ties foreskin in the groove!
  // =========================================================================
  const plastiGroup = new THREE.Group();
  // Open-ended hollow clear plastic cylinder cuff (open front aperture so glans tip peeks right out!)
  const pBell = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.305, 0.36, 28, 1, true), bellMat);
  pBell.rotation.z = -Math.PI / 2;
  pBell.position.set(0.56, 0.12, 0);
  // Front smooth rolled lip framing the open glans tip
  const pFrontLip = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.022, 10, 28), bellMat);
  pFrontLip.rotation.y = Math.PI / 2;
  pFrontLip.position.set(0.74, 0.12, 0);
  // Proximal rim + tying groove
  const pGroove = new THREE.Mesh(new THREE.TorusGeometry(0.308, 0.024, 10, 28), bellMat);
  pGroove.rotation.y = Math.PI / 2;
  pGroove.position.set(0.41, 0.12, 0);
  // Braided black silk ligature tied tightly inside the Plastibell groove with visible top knot!
  const pTie = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.018, 8, 28), sutureMat);
  pTie.rotation.y = Math.PI / 2;
  pTie.position.set(0.47, 0.12, 0);
  const pKnot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), sutureMat);
  pKnot.position.set(0.47, 0.44, 0);
  // Realistic flat break-off paddle handle (snaps off cleanly at Stage 4 after tying silk!)
  const pHandle = new THREE.Group();
  const hArch = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 18, Math.PI), bellMat);
  hArch.rotation.z = -Math.PI / 2;
  hArch.position.set(0.76, 0.12, 0);
  const hPaddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.34, 6, 12), bellMat);
  hPaddle.rotation.z = -Math.PI / 2;
  hPaddle.scale.set(1.0, 1.0, 0.35);
  hPaddle.position.set(1.10, 0.12, 0);
  pHandle.add(hArch, hPaddle);

  plastiGroup.add(pBell, pFrontLip, pGroove, pTie, pKnot, pHandle);
  addPin(plastiGroup, 'Open Plastibell Ring & Silk Tie (Glans Open for Urine!)', [0.56, 0.58, 0.12], '#0284c7', 'Open-ended clear plastic ring lets the glans tip & meatus stay completely open; silk suture tied in the groove cuts blood flow to excess skin, handle snaps off, and ring drops off in 3–10 days!');
  modelRoot.add(plastiGroup);

  // =========================================================================
  // METHOD 5: ZSR CIRCULAR STAPLER MOUNTED DIRECTLY ON THE ANATOMICAL TRAINER!
  // =========================================================================
  // Oriented horizontally along +X so it literally fits RIGHT OVER THE GLANS!
  const zsrInnerGroup = new THREE.Group(); // Metallic Inner Bell + Rod that goes over glans first!
  const zsrInnerDome = new THREE.Mesh(new THREE.SphereGeometry(0.30, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65), steelMat);
  zsrInnerDome.rotation.z = -Math.PI / 2;
  zsrInnerDome.position.set(0.58, 0.12, 0);
  const zsrCenterRod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.35, 14), steelMat);
  zsrCenterRod.rotation.z = -Math.PI / 2;
  zsrCenterRod.position.set(1.25, 0.12, 0);
  zsrInnerGroup.add(zsrInnerDome, zsrCenterRod);
  addPin(zsrInnerGroup, 'Inner Bell (Glans Shield)', [0.62, 0.55, 0.12], '#0284c7', 'Metallic bell placed beneath foreskin directly over the glans to guarantee 100% glans protection.');
  modelRoot.add(zsrInnerGroup);

  // Outer Host Shell + Circular Blade + Red Safety Cap + Twin Handles + Adjusting Knob!
  const zsrOuterGroup = new THREE.Group();
  zsrOuterGroup.position.set(1.25, 0.12, 0);
  const stAlign = new THREE.Group();
  stAlign.rotation.z = -Math.PI / 2; // rotates vertical stapler cylinder to point -X directly onto the glans!
  zsrOuterGroup.add(stAlign);

  const hostShell = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.22, 0.78, 28), stWhite);
  hostShell.position.set(0, -0.35, 0);
  const outerRim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.1, 28), stRed);
  outerRim.position.set(0, -0.75, 0);
  const bladeRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 10, 32), steelMat);
  bladeRing.rotation.x = Math.PI / 2;
  bladeRing.position.set(0, -0.79, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 20), steelMat);
  neck.position.set(0, 0.12, 0);
  const safetyCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 20), stRed);
  safetyCap.position.set(0, 0.31, 0);
  const adjKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.38, 18), stWhite);
  adjKnob.position.set(0, 0.62, 0);

  const hLPivot = new THREE.Group();
  hLPivot.position.set(-0.18, 0.1, 0);
  const hL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.85, 0.1), stWhite);
  hL.position.set(-0.18, 0.4, 0);
  hL.rotation.z = 0.36;
  hLPivot.add(hL);

  const hRPivot = new THREE.Group();
  hRPivot.position.set(0.18, 0.1, 0);
  const hR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.85, 0.1), stWhite);
  hR.position.set(0.18, 0.4, 0);
  hR.rotation.z = -0.36;
  hRPivot.add(hR);

  stAlign.add(hostShell, outerRim, bladeRing, neck, safetyCap, adjKnob, hLPivot, hRPivot);

  addPin(zsrOuterGroup, 'Outer Bell & Circular Blade', [-0.75, 0.45, 0.12], '#dc2626', 'Circular blade cuts foreskin & fires titanium micro-staples over a silicone ring simultaneously!');
  addPin(zsrOuterGroup, 'Host Shell / Body', [-0.3, -0.45, 0.12], '#64748b', 'Sterile stapler body aligned snugly over the inner bell rod.');
  addPin(zsrOuterGroup, 'Red Protective Cap', [0.32, 0.36, 0.16], '#dc2626', 'Safety lock removed right before squeezing the handles.');
  addPin(zsrOuterGroup, 'Twin Handles (Squeeze)', [0.55, -0.5, 0.12], '#0284c7', 'Firmly squeezed for 30s to cut & staple with minimal bleeding.');
  addPin(zsrOuterGroup, 'Adjusting Knob', [0.76, 0.25, 0.12], '#eab308', 'Twisted clockwise until inner bell seats tightly against blade.');
  modelRoot.add(zsrOuterGroup);

  // Post-ZSR White Silicone Hemostatic Staple Ring remaining cleanly around corona!
  const zsrStapleRing = new THREE.Group();
  const sRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.032, 12, 28), siliconeRingMat);
  sRing.rotation.y = Math.PI / 2;
  sRing.position.set(0.32, 0.12, 0);
  zsrStapleRing.add(sRing);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const staple = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.012), steelMat);
    staple.position.set(0.32, 0.12 + Math.cos(a) * 0.31, Math.sin(a) * 0.31);
    zsrStapleRing.add(staple);
  }
  addPin(zsrStapleRing, 'Silicone Ring & Titanium Micro-Staples', [0.32, 0.56, 0.05], '#16a34a', 'Hemostatic ring & tiny staples hold the wound closed neatly and detach spontaneously in 10–14 days!');
  modelRoot.add(zsrStapleRing);

  // =========================================================================
  // ACCURATE STEP DESCRIPTIONS PER METHOD
  // =========================================================================
  const BANNERS = {
    forceps_guided: [
      'Step 1 · Pre-Op Prep (NHS): Sterile Chlorhexidine scrub; foreskin intact covering glans; mark coronal line.',
      'Step 2 · Anesthesia (DPNB): Plain 1% Lidocaine (NO adrenaline!) injected at 10 & 2 o\'clock at penile base.',
      'Step 3 · Forceps-Guided Cut: Glans palpated safely proximal behind angled Kocher clamp; scalpel cuts distal edge.',
      'Step 4 · Excised Cuff & Suturing: Foreskin cuff removed; frenular hemostasis checked; 4-0 Vicryl Rapide sutures placed.',
      'Step 5 · Post-Op Healed (4–6 Weeks): Clean healed margin behind corona; dissolvable stitches gone; glans uncovered.',
    ],
    sleeve_resection: [
      'Step 1 · Pre-Op Prep: Sterile drape & marking of outer coronal skin line and inner 5 mm mucosal cuff.',
      'Step 2 · Anesthesia (DPNB): Plain 1% Lidocaine at 10 & 2 o\'clock (never with adrenaline!).',
      'Step 3 · Dual Sleeve Incision: #15 scalpel traces both circumferential lines cleanly under direct vision.',
      'Step 4 · Sleeve Excised & Sutured: Intervening skin sleeve lifted off; edges closed with absorbable 4-0 sutures.',
      'Step 5 · Post-Op Healed (4–6 Weeks): Symmetrical cosmetic margin behind corona; glans cleanly uncovered.',
    ],
    dorsal_slit: [
      'Step 1 · Pre-Op (Phimosis): Tight foreskin cleaned; adhesions gently separated.',
      'Step 2 · Anesthesia (DPNB): Plain 1% Lidocaine nerve block at 10 & 2 o\'clock.',
      'Step 3 · 12 o\'clock Dorsal Slit: Two hemostats at 10 & 2 o\'clock; blunt scissors open dorsal midline (avoiding urethra!).',
      'Step 4 · Circumferential Trim & Suture: Split flaps trimmed leaving 5 mm cuff; 4-0 Vicryl Rapide sutures placed.',
      'Step 5 · Post-Op Healed (4–6 Weeks): Full recovery with uncovered glans and dissolved stitches.',
    ],
    plastibell: [
      'Fig 1 · Pre-Op (Intact): Foreskin covers glans; glans diameter measured for matching Plastibell size.',
      'Fig 2 · Anesthesia & Retraction: DPNB block + gentle dorsal slit/retraction exposing the glans & corona.',
      'Fig 3 · Seat Plastibell & Tie Silk Ligature: Translucent bell shields glans; braided silk tied tightly in bell groove.',
      'Fig 4a · Excess Trimmed & Healing (Days 1–7): Excess foreskin trimmed & handle snapped off — bell stays on cleanly (no stitches!).',
      'Fig 4b · Healed (Days 7–10): Plastibell ring drops off spontaneously, leaving a clean healed corona.',
    ],
    stapler_zsr: [
      'ZSR Step 1 · Prep & Anesthesia: Glans sized for matching sterile stapler; DPNB with plain 1% Lidocaine.',
      'ZSR Step 2 · Seat Metallic Inner Bell: Inner Bell slides over glans underneath foreskin — 100% glans protection!',
      'ZSR Step 3 · Mount Host Shell & Tighten Knob: White stapler body slides onto rod; Adjusting Knob twists snug.',
      'ZSR Step 4 · Remove Safety Cap & Squeeze Handles: Circular blade cuts & fires titanium staples simultaneously (< 30s)!',
      'ZSR Step 5 · Stapler Withdrawn (Post-Op): Stapler slides away leaving neat silicone staple ring (detaches in 10–14 days).',
    ],
  };

  let targetPrepScale = 1.0;
  let targetPrepX = 0;
  let targetPrepOp = 0.96;
  let targetZsrOuterX = 1.65;
  let targetZsrInnerX = 0.0;

  const refreshVisibility = () => {
    const m = state.method;
    const s = state.stage;
    const isZsr = m === 'stapler_zsr';
    const isPlasti = m === 'plastibell';

    dpnbGroup.visible = s === 1 && !isZsr;
    forcepsGroup.visible = m === 'forceps_guided' && s === 2;
    sleeveGroup.visible = m === 'sleeve_resection' && s === 2;
    dorsalGroup.visible = m === 'dorsal_slit' && s === 2;

    // Plastibell stays visible across Stage 2 (with handle) AND Stage 3 (handle snapped off, healing!)
    plastiGroup.visible = isPlasti && (s === 2 || s === 3);
    pHandle.visible = isPlasti && s === 2;

    // Standard sutures in Stage 3 for Forceps, Sleeve, Dorsal Slit
    sutureGroup.visible = !isPlasti && !isZsr && s === 3;

    // Excised foreskin cuff visibly separates in Stage 3 for Forceps / Sleeve / Dorsal Slit
    excisedRing.visible = !isPlasti && !isZsr && s === 3;

    // ZSR Stapler mounted directly over the anatomical trainer!
    zsrInnerGroup.visible = isZsr && (s === 1 || s === 2 || s === 3);
    zsrOuterGroup.visible = isZsr && (s === 2 || s === 3 || s === 4);
    zsrStapleRing.visible = isZsr && s === 4;
    safetyCap.visible = isZsr && s < 3;

    if (isZsr) {
      targetZsrInnerX = s === 1 ? 0.0 : 0.0;
      targetZsrOuterX = s === 2 ? 1.28 : s === 3 ? 1.15 : 2.35; // slides in at 2, locks at 3, withdraws cleanly at 4!
      const sq = s === 3 ? 0.34 : 0;
      hLPivot.rotation.z = sq;
      hRPivot.rotation.z = -sq;
    }

    // Prepuce visual progression
    if (s === 0) {
      targetPrepScale = 1.0;
      targetPrepX = 0;
      targetPrepOp = 0.96;
    } else if (s === 1) {
      targetPrepScale = isPlasti ? 0.55 : 0.95;
      targetPrepX = isPlasti ? -0.18 : 0;
      targetPrepOp = isZsr ? 0.45 : 0.9; // translucent during ZSR Inner Bell insertion so student sees bell shielding glans!
    } else if (s === 2) {
      // In Forceps-Guided Stage 2, the single seamless stretched cuff replaces prepuceGroup (ZERO double-skin!)
      // In Dorsal Slit Stage 2, keep full-length tight foreskin covering glans so scissors & forceps grip REAL skin!
      if (m === 'forceps_guided') {
        targetPrepScale = 1.0;
        targetPrepX = 0;
        targetPrepOp = 0.0;
      } else if (m === 'dorsal_slit') {
        targetPrepScale = 1.0;
        targetPrepX = 0;
        targetPrepOp = 0.90;
      } else {
        targetPrepScale = 0.92;
        targetPrepX = 0;
        targetPrepOp = isPlasti || isZsr ? 0.42 : 0.85;
      }
    } else {
      targetPrepScale = 0.02;
      targetPrepX = 0;
      targetPrepOp = 0.0;
    }
    pinPrepuce.visible = s <= 2;
  };

  refreshVisibility();

  const setParams = (params) => {
    if (params.method) state.method = params.method;
    if (typeof params.stage === 'number') {
      state.stage = params.stage;
      state.stageElapsed = 0;
    }
    if (typeof params.walkthroughPlaying === 'boolean') {
      state.walkthroughPlaying = params.walkthroughPlaying;
      state.walkthroughTimer = 0;
      if (state.walkthroughPlaying) {
        state.stage = 0;
        state.stageElapsed = 0;
      }
    }
    refreshVisibility();
  };

  const update = (time, dt) => {
    state.stageElapsed += dt;

    if (state.walkthroughPlaying) {
      state.walkthroughTimer += dt;
      if (state.walkthroughTimer >= 3.2) {
        state.walkthroughTimer = 0;
        if (state.stage < 4) {
          state.stage += 1;
          state.stageElapsed = 0;
          refreshVisibility();
        } else {
          state.walkthroughPlaying = false;
        }
      }
    }

    const k = Math.min(1, dt * 6);
    prepuceGroup.scale.x = THREE.MathUtils.lerp(prepuceGroup.scale.x, targetPrepScale, k);
    prepuceGroup.position.x = THREE.MathUtils.lerp(prepuceGroup.position.x, targetPrepX, k);
    prepuceMat.opacity = THREE.MathUtils.lerp(prepuceMat.opacity, targetPrepOp, k);
    prepuceGroup.visible = prepuceMat.opacity > 0.03;

    // Smooth excised cuff floating gently up & distal so student clearly sees removed tissue
    if (excisedRing.visible) {
      const lift = Math.min(1, state.stageElapsed * 0.85);
      excisedRing.position.set(0.95 + lift * 0.42, 0.12 + lift * 0.35, 0);
    }

    // Method-specific accurate clinical tool motion
    if (forcepsGroup.visible) {
      // Vertical #15 Scalpel glides smoothly straight down FLUSH along the distal Kocher clamp jaw (never hits drape pad)!
      const sweep = (time * 0.36) % 1.0;
      fgScalpel.position.y = 0.38 - sweep * 0.34;
      fgScalpel.position.x = 1.06 + (0.38 - fgScalpel.position.y) * Math.tan(0.14);
    }
    if (sleeveGroup.visible) {
      // #15 Scalpel smoothly traces back-and-forth along the upper-front sleeve incision arc!
      sleevePivot.rotation.x = Math.sin(time * 1.5) * 0.68;
      slScalpel.position.x = Math.sin(time * 0.75) > 0 ? 0.14 : -0.14;
    }
    if (dorsalGroup.visible) {
      // Scissors open & snip cleanly along the 12 o'clock dorsal skin line!
      const snip = Math.abs(Math.sin(time * 3.2)) * 0.14;
      scisBladeTop.rotation.z = -snip;
      scisBladeBot.rotation.z = snip;
    }
    if (zsrOuterGroup.visible) {
      zsrOuterGroup.position.x = THREE.MathUtils.lerp(zsrOuterGroup.position.x, targetZsrOuterX, k);
      if (state.stage === 2) adjKnob.rotation.y += dt * 3.5;
    }
    if (zsrInnerGroup.visible) {
      zsrInnerGroup.position.x = THREE.MathUtils.lerp(zsrInnerGroup.position.x, targetZsrInnerX, k);
    }
  };

  const getTelemetry = () => ({
    method: state.method,
    stage: state.stage,
    walkthroughPlaying: state.walkthroughPlaying,
    bannerText: (BANNERS[state.method] || BANNERS.forceps_guided)[state.stage],
  });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.55, 1.08, 4.25], target: [0.22, 0.24, 0] },
  };
}
