import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

/**
 * Helper: Build a clean translucent anatomical human head+torso silhouette for systemic Endocrine & Lymphatic mapping
 */
function buildTranslucentBodySilhouette() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.42,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  // Head & Neck
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), bodyMat);
  head.scale.set(0.88, 1.08, 0.92);
  head.position.set(0, 1.04, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.20, 16), bodyMat);
  neck.position.set(0, 0.74, 0);

  // Shoulders & Torso
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.52, 8, 22), bodyMat);
  chest.scale.set(1.22, 1.0, 0.62);
  chest.position.set(0, 0.24, 0);

  // Pelvis & Upper Thighs
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 16), bodyMat);
  pelvis.scale.set(1.12, 0.85, 0.66);
  pelvis.position.set(0, -0.40, 0);

  [-0.18, 0.18].forEach((lx) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.48, 6, 14), bodyMat);
    thigh.position.set(lx, -0.84, 0);
    g.add(thigh);
  });
  [-0.45, 0.45].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.52, 6, 12), bodyMat);
    arm.position.set(ax, 0.24, 0);
    arm.rotation.z = Math.sign(ax) * 0.16;
    g.add(arm);
  });

  g.add(head, neck, chest, pelvis);
  return g;
}

/**
 * Helper: Build a crisp 3D Y-Shaped IgG Antibody!
 */
function buildAntibodyY(scale = 1.0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.065, 4, 8), mat);
  stem.position.y = -0.04;
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.055, 4, 8), mat);
  armL.position.set(-0.028, 0.028, 0);
  armL.rotation.z = 0.68;
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.055, 4, 8), mat);
  armR.position.set(0.028, 0.028, 0);
  armR.rotation.z = -0.68;
  g.add(stem, armL, armR);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Clinical 3D Endocrine System (Hormone Feedback + Pancreatic Islet / GLUT4) & Immune/Lymphatic System Lab
 * Completes ALL 11 / 11 Medical School Human Organ Systems!
 */
export function buildEndocrineImmuneLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'EndocrineImmuneLabRoot';

  const state = {
    subMode: 'endocrine', // 'endocrine' | 'immune'
    endocrineMode: 'normal', // 'normal' | 'high_sugar' | 't1dm' | 'graves'
    immuneMode: 'primary', // 'primary' | 'vaccine'
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // VIEW 1: 🦋 ENDOCRINE SYSTEM & HORMONE FEEDBACK LAB (LEFT BODY AXIS + RIGHT ISLET/GLUT4!)
  // =========================================================================
  const endoGroup = new THREE.Group();
  root.add(endoGroup);

  // --- LEFT ZONE (X = -1.35): Full-Body Endocrine Axis & Negative Feedback Loop ---
  const endoBody = new THREE.Group();
  endoBody.position.set(-1.35, -0.02, 0);
  endoGroup.add(endoBody);
  endoBody.add(buildTranslucentBodySilhouette());

  // 1. Hypothalamus & Pituitary Gland (Master Command Center at base of brain!)
  const hypoMat = new THREE.MeshPhysicalMaterial({ color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 0.45, roughness: 0.28 });
  const pitMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.45, roughness: 0.28 });
  const hypothalamus = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), hypoMat);
  hypothalamus.position.set(0, 1.03, 0.04);
  hypothalamus.userData.anatomyLabel = 'Hypothalamus (Links Nervous & Endocrine Systems — Secretes TRH, CRH, GnRH!)';
  const pituitary = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), pitMat);
  pituitary.position.set(0, 0.93, 0.06);
  pituitary.userData.anatomyLabel = 'Pituitary Gland ("Master Gland": TSH, ACTH, FSH, LH, GH, Prolactin · ADH & Oxytocin!)';
  endoBody.add(hypothalamus, pituitary);

  // 2. Butterfly-Shaped Thyroid Gland + 4 Gold Parathyroid Beads (anterior neck!)
  const thyroidGroup = new THREE.Group();
  thyroidGroup.position.set(0, 0.72, 0.08);
  const thyroidMat = new THREE.MeshPhysicalMaterial({ color: 0xec4899, emissive: 0x9d174d, emissiveIntensity: 0.25, roughness: 0.34, clearcoat: 0.2 });
  [-1, 1].forEach((s) => {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 18, 14), thyroidMat);
    lobe.scale.set(0.72, 1.32, 0.65);
    lobe.position.set(s * 0.068, 0, 0);
    lobe.rotation.z = -s * 0.18;
    lobe.userData.anatomyLabel = 'Thyroid Gland (T3 & T4 Set Basal Metabolic Rate + Calcitonin Lowers Blood Ca²⁺!)';
    thyroidGroup.add(lobe);
    // 2 Parathyroid glands on posterior aspect of each lobe
    [-0.045, 0.045].forEach((py) => {
      const para = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35 }));
      para.position.set(s * 0.078, py, -0.04);
      para.userData.anatomyLabel = 'Parathyroid Glands (PTH Raises Blood Ca²⁺ via Bone, Kidney & Vitamin D!)';
      thyroidGroup.add(para);
    });
  });
  const isthmus = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.042, 0.04), thyroidMat);
  thyroidGroup.add(isthmus);
  endoBody.add(thyroidGroup);

  // 3. Paired Triangular Adrenal Glands sitting atop translucent Kidneys!
  const kidneyGhostMat = new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.5, transparent: true, opacity: 0.28 });
  const adrenalMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.32, roughness: 0.34 });
  [-1, 1].forEach((s) => {
    const kid = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.08, 6, 12), kidneyGhostMat);
    kid.position.set(s * 0.15, 0.02, -0.03);
    const adr = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.075, 5), adrenalMat);
    adr.position.set(s * 0.15, 0.125, -0.02);
    adr.userData.anatomyLabel = 'Adrenal Gland (Cortex: Aldosterone, Cortisol, Androgens · Medulla: Adrenaline!)';
    endoBody.add(kid, adr);
  });

  // 4. Pancreas (Islets of Langerhans) in mid-upper abdomen
  const pancMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, emissive: 0x78350f, emissiveIntensity: 0.25, roughness: 0.38 });
  const pancCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.06, 0.05),
    new THREE.Vector3(0.02, 0.09, 0.06),
    new THREE.Vector3(0.17, 0.13, 0.04),
  ]);
  const pancreas = new THREE.Mesh(new THREE.TubeGeometry(pancCurve, 18, 0.044, 12, false), pancMat);
  pancreas.userData.anatomyLabel = 'Pancreas — Islets of Langerhans (β-Cells: Insulin Lowers Glucose · α-Cells: Glucagon Raises Glucose!)';
  endoBody.add(pancreas);

  // 5. Gonads (Ovaries/Testes endocrine axis)
  const gonadMat = new THREE.MeshPhysicalMaterial({ color: 0xec4899, emissive: 0x831843, emissiveIntensity: 0.25, roughness: 0.35 });
  [-0.11, 0.11].forEach((gx) => {
    const gn = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), gonadMat);
    gn.position.set(gx, -0.38, 0.04);
    gn.userData.anatomyLabel = 'Gonads (FSH & LH Target — Secrete Estrogen, Progesterone & Testosterone!)';
    endoBody.add(gn);
  });

  // Animated Forward Hormone Cascade (Pituitary -> Thyroid -> Adrenals) + Red NEGATIVE FEEDBACK Arc!
  const axisDownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.92, 0.07),
    new THREE.Vector3(0, 0.72, 0.09),
    new THREE.Vector3(0.08, 0.42, 0.07),
    new THREE.Vector3(0.15, 0.14, 0.02),
  ]);
  const feedbackUpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.10, 0.72, 0.09),
    new THREE.Vector3(-0.34, 0.84, 0.10),
    new THREE.Vector3(-0.24, 1.00, 0.09),
    new THREE.Vector3(-0.05, 0.96, 0.07),
  ]);
  endoBody.add(
    new THREE.Mesh(new THREE.TubeGeometry(axisDownCurve, 28, 0.011, 8, false), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })),
    new THREE.Mesh(new THREE.TubeGeometry(feedbackUpCurve, 28, 0.011, 8, false), new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.55 }))
  );

  const tshDots = [];
  const fbDots = [];
  for (let i = 0; i < 6; i++) {
    const td = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    endoBody.add(td);
    tshDots.push({ mesh: td, phase: i / 6 });
    const fd = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    endoBody.add(fd);
    fbDots.push({ mesh: fd, phase: i / 6 });
  }

  // --- RIGHT ZONE (X = +1.18): MAGNIFIED PANCREATIC ISLET + BLOOD CAPILLARY + TARGET MUSCLE CELL (GLUT4!) ---
  const isletGroup = new THREE.Group();
  isletGroup.position.set(1.18, 0.02, 0.04);
  endoGroup.add(isletGroup);

  // Top: Pancreatic Islet of Langerhans (Pink β-Cells making Insulin + Orange α-Cells making Glucagon!)
  const betaCells = [];
  const betaMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.28, roughness: 0.32 });
  const alphaMat = new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.25, roughness: 0.35 });
  const isletShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 26, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.3, transparent: true, opacity: 0.24, depthWrite: false })
  );
  isletShell.position.set(0, 0.72, 0);
  isletShell.scale.set(1.35, 0.72, 0.85);
  isletShell.userData.anatomyLabel = 'Pancreatic Islet of Langerhans (Blue β-Cells = Insulin · Orange α-Cells = Glucagon!)';
  isletGroup.add(isletShell);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const isBeta = i < 7;
    const c = new THREE.Mesh(new THREE.SphereGeometry(isBeta ? 0.085 : 0.072, 14, 12), isBeta ? betaMat : alphaMat);
    const r = isBeta ? 0.16 : 0.32;
    c.position.set(Math.cos(a) * r * 1.25, 0.72 + Math.sin(a) * r * 0.55, (i % 2 ? 0.05 : -0.04));
    isletGroup.add(c);
    if (isBeta) betaCells.push(c);
  }

  // Middle: Translucent Bloodstream Capillary Carrying Golden GLUCOSE Spheres!
  const bloodPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 1.85, 22, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  bloodPipe.rotation.z = Math.PI / 2;
  bloodPipe.position.set(0, 0.06, 0);
  bloodPipe.userData.anatomyLabel = 'Bloodstream Capillary (Normal Fasting Glucose: 4.0–5.5 mmol/L!)';
  isletGroup.add(bloodPipe);

  // Bottom: Target Muscle/Liver Cell Membrane + Insulin Receptor + Animated GLUT4 Glucose Transporter Gate!
  const targetCell = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.44, 0.52),
    new THREE.MeshPhysicalMaterial({ color: 0xfecdd3, roughness: 0.44, transparent: true, opacity: 0.65 })
  );
  targetCell.position.set(0, -0.66, 0);
  targetCell.userData.anatomyLabel = 'Target Muscle & Adipose Cell (Stores Glucose as Glycogen Once Insulin Unlocks GLUT4!)';
  isletGroup.add(targetCell);

  // Insulin Receptor (Y-shaped receptor on cell surface) + GLUT4 Channel Doors!
  const receptor = buildAntibodyY(1.3);
  receptor.position.set(-0.32, -0.38, 0.10);
  receptor.userData.anatomyLabel = 'Insulin Tyrosine Kinase Receptor (Insulin Binding Triggers GLUT4 Translocation!)';
  isletGroup.add(receptor);

  const glutLeft = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.18), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.32 }));
  const glutRight = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.18), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.32 }));
  glutLeft.position.set(0.14, -0.44, 0.10);
  glutRight.position.set(0.32, -0.44, 0.10);
  glutLeft.userData.anatomyLabel = 'GLUT4 Glucose Channel (Opens When Insulin Binds — Stays Locked in Type 1 Diabetes!)';
  isletGroup.add(glutLeft, glutRight);

  // Animated Cyan INSULIN Keys (β-Cells -> Blood -> Insulin Receptor!) & Golden GLUCOSE Particles (Blood -> Through GLUT4 Into Cell!)
  const insulinDots = [];
  const glucoseDots = [];
  const insMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
  const gluMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35, roughness: 0.25 });
  for (let i = 0; i < 8; i++) {
    const id = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), insMat);
    isletGroup.add(id);
    insulinDots.push({ mesh: id, phase: i / 8 });
  }
  for (let i = 0; i < 14; i++) {
    const gd = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), gluMat);
    isletGroup.add(gd);
    glucoseDots.push({ mesh: gd, phase: i / 14, entersCell: i % 2 === 0 });
  }

  addPin(endoGroup, 'Hypothalamus & Pituitary (Master Axis + Negative Feedback)', [-1.35, 1.32, 0.18], '#9333ea', 'Hypothalamus releases TRH/CRH → Anterior Pituitary releases TSH/ACTH → target glands release T3/T4 & Cortisol, which loop back (red) via Negative Feedback!');
  addPin(endoGroup, 'Thyroid (T3/T4) · Parathyroid (Ca²⁺) · Adrenals (Cortisol)', [-1.98, 0.56, 0.18], '#ec4899', 'Thyroid controls metabolic rate (↑T3/T4 suppresses TSH in Graves\' Hyperthyroidism!). Adrenal Cortex makes Aldosterone/Cortisol; Medulla makes Adrenaline!');
  addPin(endoGroup, 'Pancreatic Islet (Blue β-Cells = Insulin · Orange α = Glucagon)', [1.18, 1.20, 0.18], '#0284c7', 'High blood sugar stimulates β-cells to secrete Cyan Insulin diamonds into blood; Low blood sugar stimulates α-cells to secrete Glucagon!');
  addPin(endoGroup, 'Insulin Receptor & Green GLUT4 Gate (Diabetes Mechanism!)', [1.18, -1.04, 0.18], '#10b981', 'Insulin unlocks GLUT4 doors pulling Gold Glucose into muscle/fat cells! In Type 1 Diabetes (0 Insulin), GLUT4 stays shut → Glucose piles up in blood (Hyperglycemia / DKA)!');

  // =========================================================================
  // VIEW 2: 🛡️ IMMUNE & LYMPHATIC SYSTEM LAB (LEFT LYMPHATIC BODY + RIGHT MICROSCOPIC BATTLE!)
  // =========================================================================
  const immGroup = new THREE.Group();
  immGroup.visible = false;
  root.add(immGroup);

  // --- LEFT ZONE (X = -1.35): Full-Body Lymphatic Vessels, Nodes, Thymus, Spleen & Bone Marrow ---
  const lymphBody = new THREE.Group();
  lymphBody.position.set(-1.35, -0.02, 0);
  immGroup.add(lymphBody);
  lymphBody.add(buildTranslucentBodySilhouette());

  const lymphVesselMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.35, roughness: 0.3 });
  const nodeMat = new THREE.MeshPhysicalMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.4, roughness: 0.32 });

  // Thoracic Duct + Lymphatic Trunks (Legs -> Pelvis -> Thoracic Duct -> Left Subclavian Vein!)
  const lymphPaths = [
    [[-0.18, -1.02, 0.04], [-0.14, -0.45, 0.05], [-0.02, -0.10, 0.04], [-0.02, 0.52, 0.04], [-0.12, 0.62, 0.04]],
    [[0.18, -1.02, 0.04], [0.14, -0.45, 0.05], [0.02, -0.10, 0.04]],
    [[-0.44, 0.02, 0.04], [-0.36, 0.42, 0.04], [-0.12, 0.60, 0.04]],
    [[0.44, 0.02, 0.04], [0.36, 0.42, 0.04], [0.12, 0.60, 0.04]],
    [[-0.08, 0.90, 0.04], [-0.08, 0.66, 0.04]],
    [[0.08, 0.90, 0.04], [0.08, 0.66, 0.04]],
  ];
  const lymphCurves = [];
  lymphPaths.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    lymphCurves.push(c);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.014, 8, false), lymphVesselMat);
    m.userData.anatomyLabel = 'Lymphatic Vessels & Thoracic Duct (Drain Interstitial Fluid & Carry Antigens to Lymph Nodes!)';
    lymphBody.add(m);
  });

  // Cervical, Axillary & Inguinal Lymph Node Clusters (visibly pulse/swell during active immune battle!)
  const lymphNodes = [];
  [
    [-0.09, 0.78, 0.06], [0.09, 0.78, 0.06], // Cervical
    [-0.32, 0.45, 0.06], [0.32, 0.45, 0.06], // Axillary
    [-0.15, -0.46, 0.07], [0.15, -0.46, 0.07], // Inguinal
    [0.0, -0.05, 0.06], // Cisterna Chyli / Mesenteric
  ].forEach(([nx, ny, nz]) => {
    const nd = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), nodeMat);
    nd.scale.set(0.85, 1.25, 0.8);
    nd.position.set(nx, ny, nz);
    nd.userData.anatomyLabel = 'Lymph Node Cluster (Filters Lymph & Activates B/T-Cells — Swells During Infection!)';
    lymphBody.add(nd);
    lymphNodes.push(nd);
  });

  // Primary & Secondary Lymphoid Organs: Thymus (T-Cell School), Spleen (LUQ), Red Bone Marrow (Femur/Pelvis!)
  const thymus = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xf472b6, emissive: 0x9d174d, emissiveIntensity: 0.3, roughness: 0.35 })
  );
  thymus.scale.set(1.15, 0.88, 0.55);
  thymus.position.set(0.0, 0.50, 0.09);
  thymus.userData.anatomyLabel = 'Thymus (Primary Lymphoid Organ: Educates T-Cells to Prevent Autoimmunity!)';

  const spleen = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x9333ea, emissive: 0x581c87, emissiveIntensity: 0.3, roughness: 0.38 })
  );
  spleen.scale.set(0.85, 1.15, 0.72);
  spleen.position.set(0.24, 0.14, 0.02);
  spleen.userData.anatomyLabel = 'Spleen (Filters Old RBCs & Mounts Rapid IgM Defense Against Encapsulated Bacteria!)';

  const marrow = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.34, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.4 })
  );
  marrow.position.set(-0.18, -0.82, 0.02);
  marrow.userData.anatomyLabel = 'Red Bone Marrow (Generates ALL Hematopoietic Stem Cells: Neutrophils, Macrophages, B & T-Cells!)';
  lymphBody.add(thymus, spleen, marrow);

  // Animated Immune Cells patrolling upward along Lymphatic Vessels
  const lymphDots = [];
  for (let i = 0; i < 8; i++) {
    const ld = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
    lymphBody.add(ld);
    lymphDots.push({ mesh: ld, curve: lymphCurves[i % lymphCurves.length], phase: (i * 0.17) % 1.0 });
  }

  // --- RIGHT ZONE (X = +1.18): LIVE 3D MICROSCOPIC IMMUNE BATTLEGROUND! ---
  const battleGroup = new THREE.Group();
  battleGroup.position.set(1.18, 0.02, 0.06);
  immGroup.add(battleGroup);

  // 1. Invading Spiky Green Pathogen / Bacteria (Left-Top of Battleground!)
  const pathogenGroup = new THREE.Group();
  pathogenGroup.position.set(-0.56, 0.42, 0.05);
  const pathMat = new THREE.MeshPhysicalMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.35, roughness: 0.32 });
  const pathCore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 16), pathMat);
  pathCore.userData.anatomyLabel = 'Invading Pathogen / Bacterium (Covered in Surface Antigens Recognized by Immune Cells!)';
  pathogenGroup.add(pathCore);
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
  for (let i = 0; i < 14; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
    const th = Math.PI * (1 + Math.sqrt(5)) * i;
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.11, 8), spikeMat);
    sp.position.copy(dir).multiplyScalar(0.21);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pathogenGroup.add(sp);
  }
  battleGroup.add(pathogenGroup);

  // 2. Macrophage (Innate First Responder — Engulfs Pathogen & Presents Red Antigen on MHC-II!)
  const macroGroup = new THREE.Group();
  macroGroup.position.set(-0.42, -0.44, 0.04);
  const macroMat = new THREE.MeshPhysicalMaterial({ color: 0xf472b6, emissive: 0x831843, emissiveIntensity: 0.2, roughness: 0.36, transparent: true, opacity: 0.82 });
  const macroBody = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 18), macroMat);
  macroBody.scale.set(1.18, 0.92, 0.82);
  macroBody.userData.anatomyLabel = 'Macrophage (Innate Phagocyte: Eats Bacteria & Presents Antigen on MHC-II to Helper T-Cells!)';
  const macroNuc = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 12), new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.4 }));
  macroNuc.position.set(-0.04, -0.02, 0.06);
  // MHC-II pedestal holding red Antigen facing Helper T-Cell!
  const mhcAntigen = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), spikeMat);
  mhcAntigen.position.set(0.28, 0.05, 0.08);
  macroGroup.add(macroBody, macroNuc, mhcAntigen);
  battleGroup.add(macroGroup);

  // 3. Helper T-Cell (CD4⁺ Coordinator — Activates B-Cells & Killer T-Cells via Cytokines!)
  const tHelper = new THREE.Group();
  tHelper.position.set(0.32, -0.42, 0.06);
  const tHelperBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 22, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.3, roughness: 0.32 })
  );
  tHelperBody.userData.anatomyLabel = 'Helper T-Cell (CD4⁺ "General" — Secretes Cytokines Activating B-Cells & Killer T-Cells!)';
  tHelper.add(tHelperBody);
  battleGroup.add(tHelper);

  // 4. B-Cell / Plasma Cell & Memory B-Cell (Upper-Right — Fires Swarms of Y-Shaped IgG Antibodies!)
  const bCell = new THREE.Group();
  bCell.position.set(0.56, 0.42, 0.06);
  const bCellBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 22, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.28 })
  );
  bCellBody.userData.anatomyLabel = 'B-Cell / Plasma Cell (Secretes Specific Y-Shaped IgG Antibodies + Builds Long-Term Memory Cells!)';
  bCell.add(bCellBody);
  battleGroup.add(bCell);

  // Golden Memory B-Cell (glows brightly in Vaccinated / Secondary Response mode!)
  const memoryCell = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.55, roughness: 0.25 })
  );
  memoryCell.position.set(0.68, 0.84, 0.06);
  memoryCell.userData.anatomyLabel = 'Memory B-Cell (Created by Vaccines/Infection — Triggers 5× Faster Secondary IgG Surge!)';
  battleGroup.add(memoryCell);

  // Animated Cytokine Pulses (Helper T-Cell -> B-Cell!) & Swarms of Flying Y-Shaped IgG Antibodies (B-Cell -> Pathogen!)
  const cytokineDots = [];
  for (let i = 0; i < 5; i++) {
    const cd = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    battleGroup.add(cd);
    cytokineDots.push({ mesh: cd, phase: i / 5 });
  }

  const antibodySwarm = [];
  for (let i = 0; i < 10; i++) {
    const ab = buildAntibodyY(1.05);
    battleGroup.add(ab);
    antibodySwarm.push({
      mesh: ab,
      phase: i / 10,
      yArc: ((i % 5) - 2) * 0.14,
      zArc: (i % 2 ? 0.10 : -0.06),
    });
  }

  addPin(immGroup, 'Lymphatic Vessels · Nodes · Thymus · Spleen · Marrow', [-1.35, 1.32, 0.18], '#10b981', 'Red Bone Marrow produces B & T stem cells; T-cells mature in Thymus; Lymph Nodes & Spleen filter pathogens and launch adaptive immunity!');
  addPin(immGroup, 'Pathogen Neutralized by Cyan Y-Shaped IgG Antibodies', [0.58, 1.06, 0.18], '#22c55e', 'Y-shaped Antibodies (IgG) bind pathogen surface antigens (opsonization/neutralization), tagging bacteria for instant destruction!');
  addPin(immGroup, 'B-Cell & Golden Memory Cell (How Vaccines Work!)', [1.96, 1.06, 0.18], '#0284c7', 'Vaccines train Memory B & T-Cells safely so real exposure triggers an explosive, 5× faster Secondary Antibody Response before symptoms start!');
  addPin(immGroup, 'Macrophage (MHC-II) → CD4⁺ Helper T-Cell (Cytokines)', [1.18, -0.96, 0.18], '#f59e0b', 'Innate meets Adaptive: Macrophage engulfs bacteria, presents Antigen on MHC-II to CD4⁺ Helper T-Cell, which fires Cytokines activating B-Cells!');

  const applySubMode = () => {
    endoGroup.visible = state.subMode === 'endocrine';
    immGroup.visible = state.subMode === 'immune';
  };
  applySubMode();

  const setParams = (params) => {
    if (typeof params.subMode === 'string') {
      state.subMode = params.subMode;
      applySubMode();
    }
    if (typeof params.endocrineMode === 'string') state.endocrineMode = params.endocrineMode;
    if (typeof params.immuneMode === 'string') state.immuneMode = params.immuneMode;
  };

  const update = (time, dt) => {
    if (endoGroup.visible) {
      const isHighSugar = state.endocrineMode === 'high_sugar';
      const isT1DM = state.endocrineMode === 't1dm';
      const isGraves = state.endocrineMode === 'graves';

      // Thyroid enlarges & pulses bright in Graves' Hyperthyroidism!
      const thySc = isGraves ? 1.38 + Math.sin(time * 5) * 0.08 : 1.0;
      thyroidGroup.scale.setScalar(thySc);
      thyroidMat.emissiveIntensity = isGraves ? 0.72 : 0.24;

      // Pituitary TSH slows down when Graves' high T3/T4 triggers strong Negative Feedback!
      const tshSpeed = isGraves ? 0.10 : 0.42;
      const fbSpeed = isGraves ? 0.95 : 0.36;
      tshDots.forEach((d) => {
        d.phase = (d.phase + dt * tshSpeed) % 1.0;
        axisDownCurve.getPointAt(d.phase, d.mesh.position);
        d.mesh.scale.setScalar(isGraves ? 0.45 : 1.0);
      });
      fbDots.forEach((d) => {
        d.phase = (d.phase + dt * fbSpeed) % 1.0;
        feedbackUpCurve.getPointAt(d.phase, d.mesh.position);
        d.mesh.scale.setScalar(isGraves ? 1.45 : 0.95);
      });

      // β-Cells dim in Type 1 Diabetes (autoimmune loss -> zero Insulin!)
      betaCells.forEach((c) => {
        c.scale.setScalar(isT1DM ? 0.42 : isHighSugar ? 1.18 + Math.sin(time * 5) * 0.06 : 1.0);
      });

      // GLUT4 doors OPEN wide when Insulin binds (Normal / High Sugar), LOCK SHUT in Type 1 Diabetes!
      const glutOpen = isT1DM ? 0.0 : isHighSugar ? 0.16 : 0.09;
      glutLeft.position.x = 0.18 - glutOpen;
      glutRight.position.x = 0.28 + glutOpen;

      // Animate Cyan Insulin keys dropping from β-Cells -> Insulin Receptor!
      const insSpeed = isHighSugar ? 0.75 : 0.40;
      insulinDots.forEach((d) => {
        d.mesh.visible = !isT1DM;
        if (isT1DM) return;
        d.phase = (d.phase + dt * insSpeed) % 1.0;
        d.mesh.position.set(
          THREE.MathUtils.lerp(0.0, -0.32, d.phase),
          THREE.MathUtils.lerp(0.58, -0.34, d.phase),
          0.12
        );
        d.mesh.rotation.y = time * 3;
      });

      // Animate Golden Glucose: pours into Target Cell via GLUT4 if unlocked, or piles up in Bloodstream in T1DM!
      const gluSpeed = isHighSugar || isT1DM ? 0.55 : 0.34;
      glucoseDots.forEach((g) => {
        g.phase = (g.phase + dt * gluSpeed) % 1.0;
        if (!isT1DM && g.entersCell && g.phase > 0.48) {
          const dropT = (g.phase - 0.48) / 0.52;
          g.mesh.position.set(0.23, THREE.MathUtils.lerp(0.06, -0.70, dropT), 0.12);
        } else {
          g.mesh.position.set(
            THREE.MathUtils.lerp(-0.85, 0.85, g.phase),
            0.06 + Math.sin(g.phase * 14) * 0.06,
            0.06
          );
        }
      });
    }

    if (immGroup.visible) {
      const isVax = state.immuneMode === 'vaccine';

      // Lymph nodes gently pulse & immune cells patrol upward along lymphatic vessels
      lymphNodes.forEach((n, idx) => {
        const sc = (isVax ? 1.08 : 1.24) + Math.sin(time * 3 + idx) * 0.08;
        n.scale.set(0.85 * sc, 1.25 * sc, 0.8 * sc);
      });
      lymphDots.forEach((ld) => {
        ld.phase = (ld.phase + dt * (isVax ? 0.55 : 0.32)) % 1.0;
        ld.curve.getPointAt(ld.phase, ld.mesh.position);
      });

      // Pathogen shrinks/neutralizes faster under Vaccinated Secondary Antibody Surge!
      pathogenGroup.rotation.y = time * 0.8;
      pathogenGroup.rotation.z = time * 0.5;
      pathogenGroup.scale.setScalar(isVax ? 0.72 + Math.sin(time * 7) * 0.05 : 1.05 + Math.sin(time * 3) * 0.06);

      // Memory B-Cell glows vibrantly in Vaccinated Secondary Response!
      memoryCell.scale.setScalar(isVax ? 1.32 + Math.sin(time * 6) * 0.10 : 0.78);

      // Helper T-Cell fires golden Cytokines up to B-Cell
      cytokineDots.forEach((c) => {
        c.phase = (c.phase + dt * (isVax ? 0.85 : 0.45)) % 1.0;
        c.mesh.position.set(
          THREE.MathUtils.lerp(0.34, 0.54, c.phase),
          THREE.MathUtils.lerp(-0.24, 0.24, c.phase),
          0.12
        );
      });

      // Swarms of Y-Shaped IgG Antibodies fly from B-Cell -> Pathogen!
      const abSpeed = isVax ? 0.95 : 0.38;
      antibodySwarm.forEach((ab, i) => {
        ab.mesh.visible = isVax || i < 5;
        ab.phase = (ab.phase + dt * abSpeed) % 1.0;
        ab.mesh.position.set(
          THREE.MathUtils.lerp(0.42, -0.44, ab.phase),
          0.42 + Math.sin(ab.phase * Math.PI) * ab.yArc,
          0.08 + ab.zArc
        );
        ab.mesh.rotation.z = Math.PI / 2 + Math.sin(time * 4 + i) * 0.2;
      });
    }
  };

  const getCameraForSubMode = () => ({ pos: [0.02, 0.06, 5.75], target: [0.0, 0.02, 0] });

  const getTelemetry = () => {
    if (state.subMode === 'endocrine') {
      const map = {
        normal: 'Homeostasis · Glucose 5.0 mmol/L · TSH & Insulin Balanced',
        high_sugar: 'Post-Meal Spike · ↑Insulin Unlocking GLUT4 Channels!',
        t1dm: 'Type 1 Diabetes · 0 Insulin → GLUT4 Locked → Hyperglycemia!',
        graves: 'Graves\' Hyperthyroid · ↑↑T3/T4 → Negative Feedback ↓↓TSH!',
      };
      return { stageLabel: map[state.endocrineMode] || map.normal };
    }
    return {
      stageLabel:
        state.immuneMode === 'vaccine'
          ? '💉 Secondary Response · Memory B-Cells Firing 5× Faster IgG!'
          : '🦠 Primary Infection · Macrophage → CD4⁺ T-Cell → B-Cell IgG',
    };
  };

  return {
    root,
    update,
    setParams,
    getCameraForSubMode,
    getTelemetry,
    defaultCamera: { pos: [0.02, 0.06, 5.75], target: [0.0, 0.02, 0] },
  };
}
