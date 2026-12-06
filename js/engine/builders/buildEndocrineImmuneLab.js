import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

/**
 * Helper: Build an organic bumpy/ruffled biological cell mesh (Macrophage / T-Cell / B-Cell — NOT a plain sphere!)
 */
function buildOrganicCellGeometry(radius, bumpAmp = 0.08, freq = 5, segs = 32) {
  const geo = new THREE.SphereGeometry(radius, segs, Math.round(segs * 0.75));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const nx = x / len, ny = y / len, nz = z / len;
    const ripple =
      Math.sin(nx * freq + ny * (freq + 1)) *
      Math.cos(nz * freq - nx * (freq - 1)) *
      bumpAmp;
    const sc = 1 + ripple;
    pos.setXYZ(i, x * sc, y * sc, z * sc);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Build a crisp 3D Y-Shaped IgG Antibody (Heavy + Light Chains)!
 */
function buildAntibodyY(scale = 1.0) {
  const g = new THREE.Group();
  const heavyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.24,
    clearcoat: 0.35,
  });
  const lightMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });
  const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.068, 4, 8), heavyMat);
  stem.position.y = -0.042;
  [-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.056, 4, 8), heavyMat);
    arm.position.set(s * 0.028, 0.028, 0);
    arm.rotation.z = -s * 0.68;
    const light = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.036, 4, 6), lightMat);
    light.position.set(s * 0.044, 0.022, 0.006);
    light.rotation.z = -s * 0.68;
    g.add(arm, light);
  });
  g.add(stem);
  g.scale.setScalar(scale);
  return g;
}

/**
 * REAL NIH CT-Backed Clinical 3D Endocrine & Immune/Lymphatic System Simulator!
 * Streams authentic NIH Visible Human CT 3D meshes (skin_shell, brain, trachea, larynx, lungs,
 * thymus, spleen, kidneys, pancreas, liver, large_intestine) aligned in exact CCF coordinates!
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
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // VIEW 1: 🦋 ENDOCRINE SYSTEM & HORMONE FEEDBACK (REAL NIH CT ORGANS + ISLET/GLUT4!)
  // =========================================================================
  const endoGroup = new THREE.Group();
  root.add(endoGroup);

  // --- LEFT ZONE (X = -1.32): REAL NIH CT HUMAN BODY + ENDOCRINE GLANDS & FEEDBACK AXIS ---
  // CCF scale 1.72 centered vertically at chest/abdomen (y_ccf ≈ 0.34m -> local y ≈ 0.0!)
  const ENDO_SC = 1.72;
  const endoBodyRoot = new THREE.Group();
  endoBodyRoot.position.set(-1.32, -0.58, 0);
  endoBodyRoot.scale.setScalar(ENDO_SC);
  endoGroup.add(endoBodyRoot);

  let endoCtStarted = false;
  const ensureEndoCtLoaded = () => {
    if (endoCtStarted) return;
    endoCtStarted = true;

    const loadCcf = (key, matFn) => {
      const meta = NIH_ORGANS[key];
      if (!meta) return;
      loadNihAlignedOrgan({
        url: meta.url,
        tr: meta.tr,
        dim: meta.dim,
        name: `${meta.name} (NIH Visible Human CT)`,
        materialFn: matFn,
      })
        .then((model) => endoBodyRoot.add(model))
        .catch(() => {});
    };

    // Real NIH CT Translucent Clinical Body Contour
    loadCcf('skin_shell', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        roughness: 0.4,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    // Real NIH CT Brain (Glassy cortex showing Hypothalamus & Pituitary inside!)
    loadCcf('brain', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xd8b4fe,
        roughness: 0.45,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    // Real NIH CT Trachea & Larynx (framed by sculpted Butterfly Thyroid Gland!)
    loadCcf('trachea', () => new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.45, transparent: true, opacity: 0.72 }));
    loadCcf('larynx', () => new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, roughness: 0.45, transparent: true, opacity: 0.68 }));
    // Real NIH CT Kidneys (topped by crescentic golden Adrenal Glands!)
    loadCcf('kidney_left', () => new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.44, clearcoat: 0.12 }));
    loadCcf('kidney_right', () => new THREE.MeshPhysicalMaterial({ color: 0x991b1b, roughness: 0.44, clearcoat: 0.12 }));
    // Real NIH CT Pancreas (Golden Endocrine Highlight!)
    loadCcf('pancreas', () =>
      new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.35, roughness: 0.36, clearcoat: 0.16 })
    );
    // Real NIH CT Liver (Translucent Target Organ!)
    loadCcf('liver', () =>
      new THREE.MeshPhysicalMaterial({ color: 0x881337, roughness: 0.48, transparent: true, opacity: 0.24, depthWrite: false })
    );
  };

  // Sculpted Bi-Lobed Hypothalamus + Infundibulum + Anterior & Posterior Pituitary inside Real CT Brain!
  const hypoMat = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, emissive: 0x6b21a8, emissiveIntensity: 0.55, roughness: 0.28 });
  const antPitMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.55, roughness: 0.26 });
  const postPitMat = new THREE.MeshPhysicalMaterial({ color: 0xfde047, emissive: 0xa16207, emissiveIntensity: 0.45, roughness: 0.26 });

  const hypothalamus = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), hypoMat);
  hypothalamus.scale.set(1.2, 0.85, 1.0);
  hypothalamus.position.set(0.0, 0.785, 0.015);
  hypothalamus.userData.anatomyLabel = 'Hypothalamus (Links Brain to Pituitary — Secretes TRH, CRH, GnRH!)';
  const infundibulum = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.036, 8), hypoMat);
  infundibulum.position.set(0.0, 0.758, 0.018);
  const antPit = new THREE.Mesh(new THREE.SphereGeometry(0.018, 14, 12), antPitMat);
  antPit.position.set(-0.008, 0.736, 0.024);
  antPit.userData.anatomyLabel = 'Anterior Pituitary (Adenohypophysis: TSH, ACTH, FSH, LH, GH, Prolactin!)';
  const postPit = new THREE.Mesh(new THREE.SphereGeometry(0.015, 14, 12), postPitMat);
  postPit.position.set(0.009, 0.736, 0.014);
  postPit.userData.anatomyLabel = 'Posterior Pituitary (Neurohypophysis: Stores & Releases ADH & Oxytocin!)';
  endoBodyRoot.add(hypothalamus, infundibulum, antPit, postPit);

  // Lobulated Anatomical Butterfly Thyroid Gland hugging the REAL NIH CT Trachea + 4 Gold Parathyroids!
  const thyroidGroup = new THREE.Group();
  thyroidGroup.position.set(-0.004, 0.625, 0.042);
  const thyroidMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, emissive: 0x881337, emissiveIntensity: 0.3, roughness: 0.36, clearcoat: 0.22 });
  [-1, 1].forEach((s) => {
    const lobe = new THREE.Mesh(buildOrganicCellGeometry(0.032, 0.06, 6, 20), thyroidMat);
    lobe.scale.set(0.68, 1.38, 0.62);
    lobe.position.set(s * 0.028, 0, 0);
    lobe.rotation.z = -s * 0.16;
    lobe.userData.anatomyLabel = 'Thyroid Gland (Butterfly Lobes Over CT Trachea — T3/T4 Set Metabolic Rate!)';
    thyroidGroup.add(lobe);
    [-0.016, 0.016].forEach((py) => {
      const para = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45 }));
      para.position.set(s * 0.032, py, -0.018);
      para.userData.anatomyLabel = 'Parathyroid Glands (PTH Raises Blood Ca²⁺ via Bone, Kidney & Active Vitamin D!)';
      thyroidGroup.add(para);
    });
  });
  const isthmus = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.016), thyroidMat);
  thyroidGroup.add(isthmus);
  endoBodyRoot.add(thyroidGroup);

  // Crescentic Golden Adrenal Glands perched visibly atop BOTH real NIH CT Kidneys (Right sits lower under Liver!)
  const adrenalMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.42, roughness: 0.34, clearcoat: 0.16 });
  [[-0.072, 0.295, -0.025], [0.064, 0.345, -0.025]].forEach(([ax, ay, az]) => {
    const adr = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.038, 5), adrenalMat);
    adr.scale.set(1.18, 0.88, 0.78);
    adr.position.set(ax, ay, az);
    adr.userData.anatomyLabel = 'Adrenal Gland (Suprarenal Cortex: Cortisol & Aldosterone · Medulla: Adrenaline!)';
    endoBodyRoot.add(adr);
  });

  // Sleek Blue Forward Axis (Pituitary -> Thyroid -> Adrenals) + Graceful Tucked RED Negative Feedback Loop (Inhibition -)!
  const axisDownCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.735, 0.028),
    new THREE.Vector3(0.0, 0.625, 0.055),
    new THREE.Vector3(0.025, 0.48, 0.045),
    new THREE.Vector3(0.055, 0.35, 0.01),
  ]);
  const feedbackUpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.036, 0.625, 0.042),
    new THREE.Vector3(-0.048, 0.685, 0.038),
    new THREE.Vector3(-0.044, 0.745, 0.032),
    new THREE.Vector3(-0.018, 0.780, 0.022),
  ]);
  endoBodyRoot.add(
    new THREE.Mesh(new THREE.TubeGeometry(axisDownCurve, 28, 0.0045, 8, false), new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.52 })),
    new THREE.Mesh(new THREE.TubeGeometry(feedbackUpCurve, 28, 0.0045, 8, false), new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.58 }))
  );

  const tshDots = [];
  const fbDots = [];
  for (let i = 0; i < 5; i++) {
    const td = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    endoBodyRoot.add(td);
    tshDots.push({ mesh: td, phase: i / 5 });
    const fd = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    endoBodyRoot.add(fd);
    fbDots.push({ mesh: fd, phase: i / 5 });
  }

  // --- RIGHT ZONE (X = +1.18): BIOLOGICAL 3D PANCREATIC ISLET + ENDOTHELIAL CAPILLARY + PHOSPHOLIPID CELL MEMBRANE! ---
  const isletGroup = new THREE.Group();
  isletGroup.position.set(1.18, 0.02, 0.04);
  endoGroup.add(isletGroup);

  const betaCells = [];
  const betaMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.28, roughness: 0.32, clearcoat: 0.22 });
  const alphaMat = new THREE.MeshPhysicalMaterial({ color: 0xea580c, emissive: 0x9a3412, emissiveIntensity: 0.25, roughness: 0.35 });

  // Translucent Organic Islet Capsule + Clustered Sculpted β & α Endocrine Cells
  const isletShell = new THREE.Mesh(
    buildOrganicCellGeometry(0.48, 0.05, 4, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.3, transparent: true, opacity: 0.24, depthWrite: false })
  );
  isletShell.position.set(0, 0.72, 0);
  isletShell.scale.set(1.38, 0.72, 0.85);
  isletShell.userData.anatomyLabel = 'Pancreatic Islet of Langerhans (Blue β-Cells = Insulin · Orange α-Cells = Glucagon!)';
  isletGroup.add(isletShell);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isBeta = i < 8;
    const c = new THREE.Mesh(buildOrganicCellGeometry(isBeta ? 0.088 : 0.072, 0.07, 5, 16), isBeta ? betaMat : alphaMat);
    const r = isBeta ? 0.16 : 0.34;
    c.position.set(Math.cos(a) * r * 1.28, 0.72 + Math.sin(a) * r * 0.56, (i % 2 ? 0.06 : -0.04));
    isletGroup.add(c);
    if (isBeta) betaCells.push(c);
  }

  // Curved Biological Blood Capillary (open cutaway half-tube showing bloodstream & golden Glucose!)
  const capCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.92, 0.08, 0),
    new THREE.Vector3(-0.32, 0.04, 0.02),
    new THREE.Vector3(0.32, 0.04, 0.02),
    new THREE.Vector3(0.92, 0.08, 0),
  ]);
  const bloodPipe = new THREE.Mesh(
    new THREE.TubeGeometry(capCurve, 28, 0.17, 18, false),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.26, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  bloodPipe.userData.anatomyLabel = 'Bloodstream Capillary (Normal Fasting Glucose: 4.0–5.5 mmol/L!)';
  isletGroup.add(bloodPipe);

  // Sculpted Curved Biological Target Cell + Phospholipid Bilayer Bead Row (NOT a flat pink box!)
  const targetCellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.34),
    new THREE.MeshPhysicalMaterial({ color: 0xfda4af, roughness: 0.42, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  targetCellDome.scale.set(1.05, 0.72, 0.65);
  targetCellDome.position.set(0, -1.04, 0);
  targetCellDome.userData.anatomyLabel = 'Target Muscle & Liver Cell Membrane (Stores Glucose as Glycogen!)';
  isletGroup.add(targetCellDome);

  // Phospholipid Bilayer Membrane Heads curving neatly along the apical cell border!
  const lipidMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 });
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.082;
    if (Math.abs(x - 0.24) < 0.16) continue; // open doorway for GLUT4 channel!
    const yArch = -0.44 - x * x * 0.18;
    const headTop = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), lipidMat);
    headTop.position.set(x, yArch, 0.12);
    const headBot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), lipidMat);
    headBot.position.set(x, yArch - 0.055, 0.12);
    isletGroup.add(headTop, headBot);
  }

  // Transmembrane Insulin Tyrosine-Kinase Receptor + Sculpted Cylindrical GLUT4 Channel Halves!
  const receptor = buildAntibodyY(1.35);
  receptor.position.set(-0.34, -0.37, 0.12);
  receptor.userData.anatomyLabel = 'Insulin Tyrosine Kinase Receptor (Insulin Binding Triggers GLUT4 Channel Opening!)';
  isletGroup.add(receptor);

  const glutMat = new THREE.MeshPhysicalMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.28, roughness: 0.28, clearcoat: 0.35 });
  const glutLeft = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 12), glutMat);
  const glutRight = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.12, 6, 12), glutMat);
  glutLeft.position.set(0.16, -0.45, 0.12);
  glutRight.position.set(0.32, -0.45, 0.12);
  glutLeft.userData.anatomyLabel = 'GLUT4 Glucose Channel (Opens When Insulin Binds — Stays Locked in Type 1 Diabetes!)';
  isletGroup.add(glutLeft, glutRight);

  // Animated Cyan INSULIN Keys & Golden GLUCOSE Particles
  const insulinDots = [];
  const glucoseDots = [];
  const insMat = new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.45, roughness: 0.2 });
  const gluMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35, roughness: 0.25 });
  for (let i = 0; i < 8; i++) {
    const id = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), insMat);
    isletGroup.add(id);
    insulinDots.push({ mesh: id, phase: i / 8 });
  }
  for (let i = 0; i < 14; i++) {
    const gd = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 10), gluMat);
    isletGroup.add(gd);
    glucoseDots.push({ mesh: gd, phase: i / 14, entersCell: i % 2 === 0 });
  }

  addPin(endoGroup, 'Hypothalamus & Pituitary (Red Loop = Negative Feedback −)', [-1.32, 1.18, 0.16], '#9333ea', 'Hypothalamus secretes TRH/CRH → Anterior Pituitary secretes TSH/ACTH (blue downward) → Thyroid/Adrenals release T3/T4 & Cortisol, which loop back (red) via Negative Feedback!');
  addPin(endoGroup, 'Thyroid & Parathyroids', [-1.86, 0.52, 0.16], '#e11d48', 'Butterfly Thyroid hugging real NIH CT Trachea produces T3 & T4 (basal metabolic rate) + Calcitonin; 4 posterior Parathyroids secrete PTH raising blood Ca²⁺!');
  addPin(endoGroup, 'Adrenals (Over Kidneys) & CT Pancreas', [-1.86, -0.14, 0.16], '#f59e0b', 'Golden Adrenal glands sit atop BOTH real CT Kidneys (Right sits lower beneath Liver) making Cortisol, Aldosterone & Adrenaline; yellow CT Pancreas regulates blood glucose!');
  addPin(endoGroup, 'Pancreatic Islet (β = Insulin · α = Glucagon)', [1.18, 1.16, 0.16], '#0284c7', 'High blood glucose triggers β-cells to release cyan Insulin keys into the capillary; fasting/low glucose triggers α-cells to release Glucagon!');
  addPin(endoGroup, 'Insulin Receptor & Green GLUT4 Gate', [1.18, -0.96, 0.16], '#10b981', 'Insulin unlocks green GLUT4 channels pulling gold Glucose into muscle/fat cells! In Type 1 Diabetes (0 Insulin), GLUT4 locks shut → Hyperglycemia & DKA!');

  // =========================================================================
  // VIEW 2: 🛡️ IMMUNE & LYMPHATIC SYSTEM (REAL NIH CT BODY + ORGANS + ORGANIC BATTLE!)
  // =========================================================================
  const immGroup = new THREE.Group();
  immGroup.visible = false;
  root.add(immGroup);

  // --- LEFT ZONE (X = -1.32): REAL NIH CT HUMAN BODY + THYMUS, SPLEEN, LUNGS (BALT), COLON (PEYER'S) & NODES! ---
  const lymphBodyRoot = new THREE.Group();
  lymphBodyRoot.position.set(-1.32, -0.58, 0);
  lymphBodyRoot.scale.setScalar(ENDO_SC);
  immGroup.add(lymphBodyRoot);

  let immCtStarted = false;
  const ensureImmCtLoaded = () => {
    if (immCtStarted) return;
    immCtStarted = true;

    const loadCcf = (key, matFn) => {
      const meta = NIH_ORGANS[key];
      if (!meta) return;
      loadNihAlignedOrgan({
        url: meta.url,
        tr: meta.tr,
        dim: meta.dim,
        name: `${meta.name} (NIH Visible Human CT)`,
        materialFn: matFn,
      })
        .then((model) => lymphBodyRoot.add(model))
        .catch(() => {});
    };

    // Real NIH CT Clinical Cyan-Glass Human Body Contour (matching textbook Immune diagram!)
    loadCcf('skin_shell', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.38,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.FrontSide,
      })
    );
    // Real NIH CT Lungs (soft rose translucent showing BALT bronchial lymphoid nodes!)
    loadCcf('lung', () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xf472b6,
        roughness: 0.45,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    // Real NIH CT Bi-Lobed Thymus (Primary T-Cell Maturation Organ!)
    loadCcf('thymus', () =>
      new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35, roughness: 0.36, clearcoat: 0.16 })
    );
    // Real NIH CT Spleen (Left Upper Quadrant Blood Filter & IgM Factory!)
    loadCcf('spleen', () =>
      new THREE.MeshPhysicalMaterial({ color: 0x9333ea, emissive: 0x581c87, emissiveIntensity: 0.35, roughness: 0.38, clearcoat: 0.16 })
    );
    // Real NIH CT Large Intestine (Translucent gut showing Peyer's Patches & Appendix!)
    loadCcf('large_intestine', () =>
      new THREE.MeshPhysicalMaterial({ color: 0xfb923c, roughness: 0.48, transparent: true, opacity: 0.30, depthWrite: false })
    );
    // Real NIH CT Pelvis (Red Bone Marrow Hematopoiesis Site!)
    loadCcf('pelvis', () =>
      new THREE.MeshPhysicalMaterial({ color: 0xe7dec8, roughness: 0.5, transparent: true, opacity: 0.32, depthWrite: false })
    );
  };

  // Anatomical Branching Emerald Lymphatic Vessel Tree & 24 Bean-Shaped Lymph Nodes inside REAL NIH CT Body!
  const lymphVesselMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.42, roughness: 0.3 });
  const nodeMat = new THREE.MeshPhysicalMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.45, roughness: 0.3, clearcoat: 0.22 });

  const lymphPaths = [
    // Left & Right Lower Limb -> Inguinal -> Cisterna Chyli -> Thoracic Duct -> Left Subclavian Vein!
    [[-0.09, -0.22, 0.01], [-0.075, 0.04, 0.02], [-0.01, 0.24, 0.01], [-0.008, 0.54, 0.01], [0.065, 0.58, 0.01]],
    [[0.09, -0.22, 0.01], [0.075, 0.04, 0.02], [0.01, 0.24, 0.01]],
    // Left & Right Axillary / Upper Limb Trunks
    [[-0.22, 0.34, 0.0], [-0.16, 0.52, 0.01], [-0.06, 0.58, 0.01]],
    [[0.22, 0.34, 0.0], [0.16, 0.52, 0.01], [0.065, 0.58, 0.01]],
    // Cervical / Tonsillar Trunks
    [[-0.045, 0.74, 0.02], [-0.045, 0.60, 0.02]],
    [[0.045, 0.74, 0.02], [0.045, 0.60, 0.02]],
  ];
  const lymphCurves = [];
  lymphPaths.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    lymphCurves.push(c);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 22, 0.0058, 8, false), lymphVesselMat);
    m.userData.anatomyLabel = 'Lymphatic Vessels & Thoracic Duct (Drain Interstitial Fluid & Carry Antigens to Lymph Nodes!)';
    lymphBodyRoot.add(m);
  });

  // 22 Bean-Shaped Lymph Nodes (Tonsils/Adenoids, Cervical, Axillary, BALT, Mesenteric/Peyer's, Inguinal!)
  const lymphNodes = [];
  [
    [-0.032, 0.74, 0.032], [0.032, 0.74, 0.032], // Tonsils / Adenoids
    [-0.052, 0.67, 0.026], [0.052, 0.67, 0.026], // Cervical Nodes
    [-0.052, 0.62, 0.026], [0.052, 0.62, 0.026],
    [-0.165, 0.52, 0.018], [0.165, 0.52, 0.018], // Axillary Nodes
    [-0.145, 0.48, 0.018], [0.145, 0.48, 0.018],
    [-0.06, 0.49, 0.03], [0.06, 0.49, 0.03],     // BALT (Bronchus-Associated Lymphoid Tissue!)
    [-0.03, 0.34, 0.03], [0.03, 0.34, 0.03],     // Mesenteric Nodes
    [-0.075, 0.14, 0.04], [0.075, 0.14, 0.04],   // Peyer's Patches & Appendix (GALT!)
    [-0.085, 0.04, 0.032], [0.085, 0.04, 0.032], // Inguinal Nodes
    [-0.072, -0.01, 0.032], [0.072, -0.01, 0.032],
  ].forEach(([nx, ny, nz]) => {
    const nd = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), nodeMat);
    nd.scale.set(0.82, 1.32, 0.78);
    nd.position.set(nx, ny, nz);
    nd.userData.anatomyLabel = 'Lymph Node Cluster (Filters Lymph & Activates B/T-Cells — Swells During Infection!)';
    lymphBodyRoot.add(nd);
    lymphNodes.push(nd);
  });

  // Anatomical Sculpted Humerus Bone in Right Arm With Internal Cutaway Red Bone Marrow Cavity!
  const humerusGroup = new THREE.Group();
  humerusGroup.position.set(-0.22, 0.42, 0.0);
  humerusGroup.rotation.z = -0.14;
  const boneIvoryMat = new THREE.MeshPhysicalMaterial({ color: 0xf5ebd6, roughness: 0.46, clearcoat: 0.12 });
  const humShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.19, 14), boneIvoryMat);
  const humHead = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), boneIvoryMat);
  humHead.position.set(0.008, 0.105, 0);
  const humCondL = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), boneIvoryMat);
  humCondL.position.set(-0.010, -0.098, 0);
  const humCondR = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 10), boneIvoryMat);
  humCondR.position.set(0.010, -0.098, 0);
  // Subtle Red Bone Marrow window recessed cleanly inside the upper bone epiphysis/shaft!
  const marrowCore = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0085, 0.11, 5, 10),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.42 })
  );
  marrowCore.position.set(0, 0.01, 0.009);
  marrowCore.userData.anatomyLabel = 'Red Bone Marrow Inside Humerus (Generates ALL Immune Stem Cells: Macrophages, B & T-Cells!)';
  humShaft.userData.anatomyLabel = 'Humerus — Red Bone Marrow (Primary Hematopoietic Organ!)';
  humerusGroup.add(humShaft, humHead, humCondL, humCondR, marrowCore);
  lymphBodyRoot.add(humerusGroup);

  const lymphDots = [];
  for (let i = 0; i < 8; i++) {
    const ld = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }));
    lymphBodyRoot.add(ld);
    lymphDots.push({ mesh: ld, curve: lymphCurves[i % lymphCurves.length], phase: (i * 0.17) % 1.0 });
  }

  // --- RIGHT ZONE (X = +1.18): ORGANIC SCULPTED 3D MICROSCOPIC IMMUNE BATTLEGROUND! ---
  const battleGroup = new THREE.Group();
  battleGroup.position.set(1.18, 0.02, 0.06);
  immGroup.add(battleGroup);

  // 1. Spiky Rod/Coccus Pathogen Bacterium with Red Surface Antigens & Flagellar Pili
  const pathogenGroup = new THREE.Group();
  pathogenGroup.position.set(-0.56, 0.44, 0.05);
  const pathCore = new THREE.Mesh(
    buildOrganicCellGeometry(0.18, 0.08, 6, 26),
    new THREE.MeshPhysicalMaterial({ color: 0x16a34a, emissive: 0x14532d, emissiveIntensity: 0.35, roughness: 0.35, clearcoat: 0.25 })
  );
  pathCore.userData.anatomyLabel = 'Invading Pathogen / Bacterium (Covered in Red Surface Antigens Targeted by IgG!)';
  pathogenGroup.add(pathCore);
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
  for (let i = 0; i < 16; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
    const th = Math.PI * (1 + Math.sqrt(5)) * i;
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.11, 8), spikeMat);
    sp.position.copy(dir).multiplyScalar(0.205);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    pathogenGroup.add(sp);
  }
  battleGroup.add(pathogenGroup);

  // 2. Sculpted Amoeboid MACROPHAGE with Organic Pseudopods, Kidney Nucleus & MHC-II Antigen Dock!
  const macroGroup = new THREE.Group();
  macroGroup.position.set(-0.42, -0.44, 0.04);
  const macroMat = new THREE.MeshPhysicalMaterial({
    color: 0xf472b6,
    emissive: 0x831843,
    emissiveIntensity: 0.18,
    roughness: 0.42,
    transparent: true,
    opacity: 0.76,
    clearcoat: 0.2,
  });
  const macroBody = new THREE.Mesh(buildOrganicCellGeometry(0.25, 0.14, 4, 28), macroMat);
  macroBody.scale.set(1.20, 0.94, 0.84);
  macroBody.userData.anatomyLabel = 'Macrophage (Innate Phagocyte: Extends Pseudopods to Engulf Bacteria & Presents Antigen on MHC-II!)';
  // Smooth organic engulfing amoeboid cup lobes (zero bunny-ear cylinders!)
  [[-0.17, 0.14, 0.03, 0.85, 0.55], [0.10, 0.17, 0.04, 0.72, 0.52], [-0.21, -0.08, 0.02, 0.65, 0.48]].forEach(([px, py, pz, sx, sy]) => {
    const pod = new THREE.Mesh(buildOrganicCellGeometry(0.11, 0.12, 4, 16), macroMat);
    pod.position.set(px, py, pz);
    pod.scale.set(sx, sy, 0.72);
    macroGroup.add(pod);
  });
  const macroNuc = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.08, 6, 12),
    new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.4 })
  );
  macroNuc.position.set(-0.04, -0.02, 0.04);
  macroNuc.rotation.z = 0.5;
  // MHC-II Receptor Stem + Red Presented Antigen facing CD4+ Helper T-Cell!
  const mhcStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
  mhcStem.rotation.z = Math.PI / 2;
  mhcStem.position.set(0.28, 0.04, 0.06);
  const mhcAntigen = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), spikeMat);
  mhcAntigen.position.set(0.35, 0.04, 0.06);
  macroGroup.add(macroBody, macroNuc, mhcStem, mhcAntigen);
  battleGroup.add(macroGroup);

  // 3. Textured Ruffled CD4⁺ Helper T-Cell (Docked via TCR to MHC-II Antigen, Firing Golden Cytokines!)
  const tHelper = new THREE.Group();
  tHelper.position.set(0.34, -0.42, 0.06);
  const tHelperBody = new THREE.Mesh(
    buildOrganicCellGeometry(0.20, 0.10, 7, 26),
    new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.28, roughness: 0.38, clearcoat: 0.18 })
  );
  tHelperBody.userData.anatomyLabel = 'Helper T-Cell (CD4⁺ "General" — Docks to MHC-II & Secretes IL-2/IFN-γ Cytokines!)';
  tHelper.add(tHelperBody);
  battleGroup.add(tHelper);

  // 4. Ruffled B-Cell / Plasma Cell & Radiant Golden Memory B-Cell (Launches Swarms of Y-Shaped IgG!)
  const bCell = new THREE.Group();
  bCell.position.set(0.56, 0.44, 0.06);
  const bCellBody = new THREE.Mesh(
    buildOrganicCellGeometry(0.22, 0.10, 7, 26),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.34, roughness: 0.34, clearcoat: 0.22 })
  );
  bCellBody.userData.anatomyLabel = 'B-Cell / Plasma Cell (Secretes Specific Y-Shaped IgG Antibodies + Builds Memory Cells!)';
  bCell.add(bCellBody);
  battleGroup.add(bCell);

  const memoryCell = new THREE.Mesh(
    buildOrganicCellGeometry(0.14, 0.09, 6, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.55, roughness: 0.28, clearcoat: 0.25 })
  );
  memoryCell.position.set(0.68, 0.86, 0.06);
  memoryCell.userData.anatomyLabel = 'Memory B-Cell (Created by Vaccines/Infection — Triggers 5× Faster Secondary IgG Surge!)';
  battleGroup.add(memoryCell);

  // Animated Cytokine Pulses & Swarms of Flying 3D Y-Shaped IgG Antibodies!
  const cytokineDots = [];
  for (let i = 0; i < 5; i++) {
    const cd = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    battleGroup.add(cd);
    cytokineDots.push({ mesh: cd, phase: i / 5 });
  }

  const antibodySwarm = [];
  for (let i = 0; i < 10; i++) {
    const ab = buildAntibodyY(1.08);
    battleGroup.add(ab);
    antibodySwarm.push({
      mesh: ab,
      phase: i / 10,
      yArc: ((i % 5) - 2) * 0.14,
      zArc: (i % 2 ? 0.10 : -0.06),
    });
  }

  addPin(immGroup, 'CT Thymus · Spleen · Lungs (BALT) · Bone Marrow · Nodes', [-1.32, 1.18, 0.16], '#10b981', 'Real Visible Human CT Thymus (T-cell school), Spleen (IgM blood filter), Lungs (BALT), Intestine (Peyer\'s Patches & Appendix), Humerus Red Bone Marrow & Lymphatic Vessels!');
  addPin(immGroup, 'Pathogen + Y-Shaped IgG Antibodies', [0.56, 0.96, 0.16], '#16a34a', 'Y-shaped Antibodies (IgG) lock onto pathogen surface antigens (opsonization/neutralization), tagging bacteria for instant destruction!');
  addPin(immGroup, 'B-Cell & Golden Memory Cell', [1.82, 1.14, 0.16], '#0284c7', 'Vaccines train Memory B & T-Cells safely so real exposure triggers an explosive, 5× faster Secondary Antibody Response before symptoms start!');
  addPin(immGroup, 'Macrophage (MHC-II) → CD4⁺ Helper T-Cell', [1.18, -0.92, 0.16], '#f59e0b', 'Innate meets Adaptive: Amoeboid Macrophage engulfs bacteria, presents Antigen on MHC-II to CD4⁺ Helper T-Cell, which fires Cytokines activating B-Cells!');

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
    if (root.visible) {
      if (endoGroup.visible && !endoCtStarted) ensureEndoCtLoaded();
      if (immGroup.visible && !immCtStarted) ensureImmCtLoaded();
    }

    if (endoGroup.visible) {
      const isHighSugar = state.endocrineMode === 'high_sugar';
      const isT1DM = state.endocrineMode === 't1dm';
      const isGraves = state.endocrineMode === 'graves';

      const thySc = isGraves ? 1.42 + Math.sin(time * 5) * 0.08 : 1.0;
      thyroidGroup.scale.setScalar(thySc);
      thyroidMat.emissiveIntensity = isGraves ? 0.78 : 0.28;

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

      betaCells.forEach((c) => {
        c.scale.setScalar(isT1DM ? 0.42 : isHighSugar ? 1.18 + Math.sin(time * 5) * 0.06 : 1.0);
      });

      const glutOpen = isT1DM ? 0.0 : isHighSugar ? 0.14 : 0.08;
      glutLeft.position.x = 0.20 - glutOpen;
      glutRight.position.x = 0.28 + glutOpen;

      const insSpeed = isHighSugar ? 0.75 : 0.40;
      insulinDots.forEach((d) => {
        d.mesh.visible = !isT1DM;
        if (isT1DM) return;
        d.phase = (d.phase + dt * insSpeed) % 1.0;
        d.mesh.position.set(
          THREE.MathUtils.lerp(0.0, -0.34, d.phase),
          THREE.MathUtils.lerp(0.58, -0.33, d.phase),
          0.14
        );
        d.mesh.rotation.y = time * 3;
      });

      const gluSpeed = isHighSugar || isT1DM ? 0.55 : 0.34;
      glucoseDots.forEach((g) => {
        g.phase = (g.phase + dt * gluSpeed) % 1.0;
        if (!isT1DM && g.entersCell && g.phase > 0.48) {
          const dropT = (g.phase - 0.48) / 0.52;
          g.mesh.position.set(0.24, THREE.MathUtils.lerp(0.05, -0.74, dropT), 0.14);
        } else {
          capCurve.getPointAt(g.phase, g.mesh.position);
          g.mesh.position.y += Math.sin(g.phase * 14) * 0.05;
          g.mesh.position.z += 0.05;
        }
      });
    }

    if (immGroup.visible) {
      const isVax = state.immuneMode === 'vaccine';

      lymphNodes.forEach((n, idx) => {
        const sc = (isVax ? 1.08 : 1.24) + Math.sin(time * 3 + idx) * 0.08;
        n.scale.set(0.82 * sc, 1.32 * sc, 0.78 * sc);
      });
      lymphDots.forEach((ld) => {
        ld.phase = (ld.phase + dt * (isVax ? 0.55 : 0.32)) % 1.0;
        ld.curve.getPointAt(ld.phase, ld.mesh.position);
      });

      pathogenGroup.rotation.y = time * 0.8;
      pathogenGroup.rotation.z = time * 0.5;
      pathogenGroup.scale.setScalar(isVax ? 0.72 + Math.sin(time * 7) * 0.05 : 1.05 + Math.sin(time * 3) * 0.06);
      macroBody.rotation.y = Math.sin(time * 1.1) * 0.18;
      memoryCell.scale.setScalar(isVax ? 1.32 + Math.sin(time * 6) * 0.10 : 0.78);

      cytokineDots.forEach((c) => {
        c.phase = (c.phase + dt * (isVax ? 0.85 : 0.45)) % 1.0;
        c.mesh.position.set(
          THREE.MathUtils.lerp(0.36, 0.54, c.phase),
          THREE.MathUtils.lerp(-0.24, 0.24, c.phase),
          0.12
        );
      });

      const abSpeed = isVax ? 0.95 : 0.38;
      antibodySwarm.forEach((ab, i) => {
        ab.mesh.visible = isVax || i < 5;
        ab.phase = (ab.phase + dt * abSpeed) % 1.0;
        ab.mesh.position.set(
          THREE.MathUtils.lerp(0.42, -0.44, ab.phase),
          0.44 + Math.sin(ab.phase * Math.PI) * ab.yArc,
          0.08 + ab.zArc
        );
        ab.mesh.rotation.z = Math.PI / 2 + Math.sin(time * 4 + i) * 0.2;
      });
    }
  };

  const getCameraForSubMode = () => ({ pos: [0.48, 0.06, 6.25], target: [0.48, 0.02, 0] });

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
    defaultCamera: { pos: [0.48, 0.06, 6.25], target: [0.48, 0.02, 0] },
  };
}
