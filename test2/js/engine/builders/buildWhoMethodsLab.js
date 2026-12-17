import * as THREE from 'three';
import { getClinicalTextures } from '../textures.js?v=10';
import { makeClinicalPin } from '../labels.js?v=12';
import {
  createAnatomicalGlansGeometry,
  createAnatomicalShaftGeometry,
  createAnatomicalPrepuceGeometry,
  createAnatomicalFrenulumGeometry,
  createAnatomicalScrotumGeometry,
} from '../anatomyGeometry.js?v=23';

/**
 * TAB 5: WHO & NHS CLINICAL CIRCUMCISION METHODS TRAINER (v22 — ZERO CLIPPING / 穿模 ACROSS ALL 6 METHODS × 5 STAGES)
 *  - Seamless shaft -> prepuce -> glans anatomical continuity anchored into suprapubic body & bilobed scrotum
 *  - Authentic fenestrated sterile teal OR surgical drape (real circular aperture around penile base — zero drape-through-skin!)
 *  - Medical-grade instrument-tissue geometry for all 6 techniques:
 *      01 Forceps-Guided · 02 Dorsal Slit · 03 Sleeve Resection
 *      04 Plastibell Ring · 05 Gomco & Mogen Clamps · 06 WHO ShangRing & ZSR Stapler
 */
export function buildWhoMethodsLab({ onSelect }) {
  const root = new THREE.Group();
  root.name = 'WhoMethodsLabRoot';
  const tex = getClinicalTextures();

  const state = {
    methodId: 'forceps_guided',
    stage: 0, // 0..4
    playing: false,
    timer: 0,
  };

  // =========================================================================
  // 1. STERILE OR TABLE DRAPE + FENESTRATED APERTURE + CONNECTED BODY & SCROTUM
  // =========================================================================
  const drapeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, map: tex.drape, roughness: 0.84, side: THREE.DoubleSide });
  const fenEdgeMat = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.58 });

  // Horizontal sterile OR table surface cleanly BELOW the scrotum (y = -0.82 -> zero slicing through scrotum!)
  const tableDrape = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.80, 0.06, 48), drapeMat);
  tableDrape.scale.set(1.22, 1, 0.86);
  tableDrape.position.set(0.14, -0.84, 0);
  root.add(tableDrape);

  // Upright/tilted Fenestrated Sterile Surgical Drape with a REAL circular aperture framing the penile base!
  const fenShape = new THREE.Shape();
  fenShape.moveTo(-1.18, -0.78);
  fenShape.lineTo(1.18, -0.78);
  fenShape.quadraticCurveTo(1.28, 0.12, 1.06, 0.78);
  fenShape.quadraticCurveTo(0, 0.94, -1.06, 0.78);
  fenShape.quadraticCurveTo(-1.28, 0.12, -1.18, -0.78);
  const fenHole = new THREE.Path();
  fenHole.absellipse(0, 0.02, 0.42, 0.44, 0, Math.PI * 2, true, 0);
  fenShape.holes.push(fenHole);

  const fenDrape = new THREE.Mesh(
    new THREE.ExtrudeGeometry(fenShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3 }),
    drapeMat
  );
  fenDrape.rotation.y = Math.PI / 2;
  fenDrape.position.set(-0.98, 0.02, 0);
  fenDrape.userData.anatomyLabel = 'Sterile Fenestrated Surgical OR Drape';
  fenDrape.userData.structKey = 'pelvic_body';

  const fenBorder = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.018, 12, 48), fenEdgeMat);
  fenBorder.rotation.y = Math.PI / 2;
  fenBorder.scale.set(1, 1.04, 1);
  fenBorder.position.set(-0.94, 0.04, 0);

  // Connected Suprapubic Soft-Tissue Base behind the fenestration + Bilobed Scrotum resting cleanly above the table drape!
  const bodyMount = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 36, 26),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a68a, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.01, roughness: 0.58 })
  );
  bodyMount.scale.set(0.55, 0.76, 0.92);
  bodyMount.position.set(-1.18, 0.02, 0);

  const scrotumBase = new THREE.Mesh(
    createAnatomicalScrotumGeometry({ width: 0.46, height: 0.70, depth: 0.30 }),
    new THREE.MeshPhysicalMaterial({ color: 0xcf957b, map: tex.scrotum, bumpMap: tex.scrotumBump, bumpScale: 0.02, roughness: 0.62 })
  );
  scrotumBase.rotation.y = Math.PI / 2;
  scrotumBase.rotation.z = 0.24;
  scrotumBase.position.set(-0.76, -0.40, 0);
  scrotumBase.userData.anatomyLabel = 'Bilobed Scrotum (Protected Below Sterile Fenestration)';
  scrotumBase.userData.structKey = 'testis';

  root.add(fenDrape, fenBorder, bodyMount, scrotumBase);

  // =========================================================================
  // 2. ANATOMICAL SURGICAL SPECIMEN (Proximal = -X, Distal Glans = +X, Dorsal = +Y)
  // =========================================================================
  const trainer = new THREE.Group();
  trainer.position.set(-0.18, 0.04, 0);
  root.add(trainer);

  // Maps anatFrame local (-Y -> +X distal, +Z -> +Y dorsal, +X -> -Z back)
  const anatFrame = new THREE.Group();
  anatFrame.rotation.z = Math.PI / 2;
  anatFrame.rotation.x = -Math.PI / 2;
  trainer.add(anatFrame);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ae92,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.012,
    roughness: 0.54,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc7b5),
  });
  const glansMat = new THREE.MeshPhysicalMaterial({
    color: 0xd68592,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.004,
    roughness: 0.30,
    clearcoat: 0.30,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffb5c2),
  });
  const cuffMat = new THREE.MeshPhysicalMaterial({
    color: 0xe29aa3,
    map: tex.glans,
    roughness: 0.36,
    sheen: 0.30,
    sheenColor: new THREE.Color(0xffc0cb),
  });
  const dartosExposedMat = new THREE.MeshPhysicalMaterial({
    color: 0xc96b63,
    map: tex.muscle,
    roughness: 0.44,
    clearcoat: 0.22,
  });
  const prepMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ae92,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.012,
    roughness: 0.52,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc7b5),
    side: THREE.DoubleSide,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.24, metalness: 0.85 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x6366f1 });
  const bellMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.10,
    clearcoat: 0.55,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });
  const sutureMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35 });
  const dpnbMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.34 });
  const stWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.20, clearcoat: 0.32 });
  const stRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.26, clearcoat: 0.25 });

  // Proximal Penile Shaft rooted seamlessly inside bodyMount behind fenestration (yTop = 1.06, botRadius = 0.268)
  const shaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.308, botRadius: 0.268, yTop: 1.06, yBot: 0.12, capTop: false }),
    skinMat
  );
  shaft.userData.structKey = 'dorsal_nvb';
  shaft.userData.anatomyLabel = 'Proximal Penile Shaft Skin (Preserved)';

  // Watertight 5 mm Inner Mucosal Cuff extending cleanly INSIDE the oblique ventral glans corona (yBot = -0.16 -> ZERO gap!)
  const cuff = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.266, botRadius: 0.244, yTop: 0.14, yBot: -0.16, capTop: false, heightSegs: 16 }),
    cuffMat
  );
  cuff.userData.structKey = 'prepuce';
  cuff.userData.anatomyLabel = '5 mm Inner Mucosal Cuff (WHO/NHS Surgical Landmark)';

  // Exposed Dartos Fascia bed visible ONLY during Sleeve Resection Stage 2!
  const sleeveDartosBed = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.262, botRadius: 0.254, yTop: 0.16, yBot: -0.14, capTop: false, heightSegs: 14 }),
    dartosExposedMat
  );
  sleeveDartosBed.visible = false;
  sleeveDartosBed.userData.structKey = 'dorsal_nvb';
  sleeveDartosBed.userData.anatomyLabel = 'Underlying Dartos Fascia & Superficial Vessels (Sleeve Dissection Plane)';

  // Protected Glans Penis (x_t = 0.00 -> +0.68, baseRadius = 0.256, coronaRadius = 0.296)
  const glans = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.256, coronaRadius: 0.296, length: 0.68 }),
    glansMat
  );
  glans.userData.structKey = 'glans';
  glans.userData.anatomyLabel = 'Protected Glans Penis & Oblique Corona';

  const meatus = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.068, 0.012),
    new THREE.MeshStandardMaterial({ color: 0x6b1e2d, roughness: 0.45 })
  );
  meatus.position.set(0, -0.625, -0.056);
  meatus.rotation.x = 0.35;

  const frenulum = new THREE.Mesh(
    createAnatomicalFrenulumGeometry({ glansRadius: 0.256, glansLength: 0.68, retraction: 0.92, ventralTent: 0.68, shaftRadius: 0.256 }),
    cuffMat
  );
  frenulum.userData.anatomyLabel = 'Ventral Frenulum & 6 o’clock Frenular Artery (Hemostasis Site)';
  frenulum.userData.structKey = 'prepuce';

  // --- METHOD-SPECIFIC CONTINUOUS PREPUCE GEOMETRIES (ALL start flush at baseY=0.14, shaftRadius=0.268 -> ZERO seam!) ---

  // A. Standard Intact Prepuce (Stage 0 all methods; Stage 1 Dorsal Slit & Sleeve; generous tip clearance -> ZERO meatus speckle!)
  const prepuceIntact = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({
      shaftRadius: 0.268,
      glansMaxRadius: 0.360,
      glansLength: 0.72,
      retraction: 0.0,
      apertureFactor: 0.88,
      baseY: 0.14,
    }),
    prepMat
  );
  prepuceIntact.userData.structKey = 'prepuce';
  prepuceIntact.userData.anatomyLabel = 'Intact Prepuce (Continuous Double-Layered Foreskin)';

  // B. Tractioned Prepuce for Forceps-Guided (Stages 1–2): pulled cleanly distal to glans (x_t -> +0.98) with pinched clamp waist at x_t = +0.76!
  const prepuceTraction = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({
      shaftRadius: 0.268,
      glansMaxRadius: 0.358,
      glansLength: 0.68,
      retraction: 0.0,
      apertureFactor: 0.86,
      baseY: 0.14,
      tractionExt: 0.34,
      cinchT: 0.78,
      cinchDepth: 0.085,
    }),
    prepMat
  );
  prepuceTraction.visible = false;
  prepuceTraction.userData.structKey = 'prepuce';
  prepuceTraction.userData.anatomyLabel = 'Tractioned Distal Prepuce (Clamped Safely Distal to Glans)';

  // C. Authentic V-Parted Dorsal Slit Prepuce (Dorsal Slit Stage 2): 12 o'clock dorsal slit opens cleanly exposing protected glans!
  const prepuceDorsalSlit = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({
      shaftRadius: 0.268,
      glansMaxRadius: 0.356,
      glansLength: 0.68,
      retraction: 0.12,
      apertureFactor: 1.0,
      baseY: 0.14,
      dorsalSlit: 0.88,
    }),
    prepMat
  );
  prepuceDorsalSlit.visible = false;
  prepuceDorsalSlit.userData.structKey = 'prepuce';
  prepuceDorsalSlit.userData.anatomyLabel = '12 o’clock Dorsal Slit Prepuce (Protected Glans Under Direct Vision)';

  // D. Plastibell-Draped Prepuce (Stages 1–2): drapes smoothly over protective blue bell and cinches into ligature groove at x_t = +0.26!
  const prepucePlastibell = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({
      shaftRadius: 0.268,
      glansMaxRadius: 0.362,
      glansLength: 0.68,
      retraction: 0.0,
      apertureFactor: 0.92,
      baseY: 0.14,
      tractionExt: 0.06,
      cinchT: 0.44,
      cinchDepth: 0.036,
    }),
    prepMat
  );
  prepucePlastibell.visible = false;
  prepucePlastibell.userData.structKey = 'prepuce';
  prepucePlastibell.userData.anatomyLabel = 'Prepuce Draped Over Protective Plastibell & Cinched by Ligature';

  // E. Short Trimmed Plastibell Collar (Plastibell Stage 3): redundant distal skin excised cleanly distal to silk tie!
  const prepucePlastibellTrim = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.272, botRadius: 0.318, yTop: 0.15, yBot: -0.27, capTop: false, heightSegs: 16 }),
    prepMat
  );
  prepucePlastibellTrim.visible = false;
  prepucePlastibellTrim.userData.structKey = 'prepuce';
  prepucePlastibellTrim.userData.anatomyLabel = 'Trimmed Prepuce Rim Compressed Inside Plastibell Groove';

  // F. Gomco-Drawn Prepuce (Gomco Stages 1–3): drawn cleanly through circular aperture of steel baseplate (zero plate clipping!)
  const prepuceGomco = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({
      shaftRadius: 0.268,
      glansMaxRadius: 0.352,
      glansLength: 0.68,
      retraction: 0.0,
      apertureFactor: 0.78,
      baseY: 0.14,
      tractionExt: 0.22,
      cinchT: 0.56,
      cinchDepth: 0.055,
    }),
    prepMat
  );
  prepuceGomco.visible = false;
  prepuceGomco.userData.structKey = 'prepuce';
  prepuceGomco.userData.anatomyLabel = 'Prepuce Drawn Through Gomco Baseplate Aperture (Glans Shielded by Bell)';

  // G. Retracted Corrugated Prepuce Collar (ShangRing/ZSR Stage 1 sizing & inner bell seating)
  const prepuceRetracted = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({
      shaftRadius: 0.272,
      glansMaxRadius: 0.345,
      glansLength: 0.68,
      retraction: 0.90,
      apertureFactor: 1.0,
      corrugatedFolds: true,
    }),
    prepMat
  );
  prepuceRetracted.visible = false;
  prepuceRetracted.userData.structKey = 'prepuce';

  anatFrame.add(
    shaft,
    cuff,
    sleeveDartosBed,
    glans,
    meatus,
    frenulum,
    prepuceIntact,
    prepuceTraction,
    prepuceDorsalSlit,
    prepucePlastibell,
    prepucePlastibellTrim,
    prepuceGomco,
    prepuceRetracted
  );

  // =========================================================================
  // 3. EXCISED SPECIMEN DISH ON STERILE TABLE DRAPE (Stages 3–4)
  // =========================================================================
  const specimenGroup = new THREE.Group();
  specimenGroup.position.set(0.68, -0.76, 0.56);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.26, 0.04, 32), steelMat);
  const excisedCuff = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.052, 16, 36), prepMat);
  excisedCuff.rotation.x = Math.PI / 2;
  excisedCuff.position.y = 0.05;
  excisedCuff.userData.anatomyLabel = 'Excised Prepuce Specimen (Sent for Histology in BXO)';
  excisedCuff.userData.structKey = 'prepuce';
  specimenGroup.add(dish, excisedCuff);
  specimenGroup.visible = false;
  root.add(specimenGroup);

  // =========================================================================
  // 4. MEDICAL-GRADE SURGICAL INSTRUMENTS (ZERO TOOL-SKIN OVERLAP / 穿模!)
  // =========================================================================
  function makeForceps(len = 0.86, gap = 0.018) {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.018, 0.024), steelMat);
    b1.position.set(len * 0.5, gap, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.018, 0.024), steelMat);
    b2.position.set(len * 0.5, -gap, 0);
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.032, 12), darkSteelMat);
    pivot.rotation.x = Math.PI / 2;
    pivot.position.set(len * 0.55, 0, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 8, 16), steelMat);
    r1.position.set(len + 0.062, 0.062, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 8, 16), steelMat);
    r2.position.set(len + 0.062, -0.062, 0);
    g.add(b1, b2, pivot, r1, r2);
    return g;
  }

  function makeScalpel() {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.032, 0.014), steelMat);
    handle.position.set(0.32, 0, 0);
    // Curved #15 surgical scalpel blade
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.05, -0.014);
    bladeShape.lineTo(-0.11, -0.014);
    bladeShape.quadraticCurveTo(-0.15, 0.004, -0.07, 0.024);
    bladeShape.lineTo(0.05, 0.014);
    bladeShape.closePath();
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.005, bevelEnabled: false }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.10, metalness: 0.95 })
    );
    blade.position.set(0, 0, -0.0025);
    g.add(handle, blade);
    return g;
  }

  function makeSurgicalScissors() {
    const g = new THREE.Group();
    [-1, 1].forEach((s) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.020), steelMat);
      blade.position.set(0.20, s * 0.014, 0);
      blade.rotation.z = s * 0.12;
      const shank = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.014, 0.016), steelMat);
      shank.position.set(0.56, -s * 0.036, 0);
      shank.rotation.z = -s * 0.12;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 16), steelMat);
      ring.position.set(0.78, -s * 0.066, 0);
      g.add(blade, shank, ring);
    });
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.028, 10), darkSteelMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(0.38, 0, 0);
    g.add(screw);
    return g;
  }

  // STAGE 0: DPNB ANESTHESIA AT 10 & 2 O'CLOCK (Plain 1% Lidocaine)
  const dpnbGroup = new THREE.Group();
  [-0.15, 0.15].forEach((z) => {
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), dpnbMat);
    aura.position.set(-0.62, 0.25, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.44, 8), steelMat);
    needle.position.set(-0.62, 0.51, z * 1.25);
    needle.rotation.x = -Math.sign(z) * 0.24;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }));
    hub.position.set(-0.62, 0.72, z * 1.52);
    hub.rotation.x = -Math.sign(z) * 0.24;
    dpnbGroup.add(aura, needle, hub);
  });
  trainer.add(dpnbGroup);

  // STAGE 3: 4-0 ABSORBABLE INTERRUPTED SUTURES AROUND 5 mm MUCOSAL CUFF (Zero clipping!)
  const sutureGroup = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0048, 6, 12), sutureMat);
    st.position.set(-0.12, Math.sin(a) * 0.264, Math.cos(a) * 0.278);
    st.rotation.y = a;
    sutureGroup.add(st);
  }
  trainer.add(sutureGroup);

  // METHOD 1: FORCEPS-GUIDED — Clamps cleanly across tractioned waist at x_t = +0.76 (safely distal to glans at +0.68!)
  const fgGroup = new THREE.Group();
  const fgClamp = makeForceps(0.86, 0.024);
  fgClamp.position.set(0.76, 0, -0.42);
  fgClamp.rotation.y = -Math.PI / 2; // Jaws run across Z pinching the tractioned waist cleanly!
  const fgScalpel = makeScalpel();
  // #15 Scalpel glides flush along the distal steel face of the forceps (x_t = +0.805 -> ZERO glans or skin clipping!)
  fgScalpel.position.set(0.805, 0.26, 0.10);
  fgScalpel.rotation.z = -Math.PI * 0.48;
  fgGroup.add(fgClamp, fgScalpel);
  trainer.add(fgGroup);

  // METHOD 2: DORSAL SLIT — 10 & 2 o'clock hemostats + contoured 12 o'clock dorsal crush line + surgical scissors
  const dsGroup = new THREE.Group();
  const dsHemostats = new THREE.Group();
  [-0.11, 0.11].forEach((z) => {
    const h = makeForceps(0.56, 0.014);
    h.position.set(0.68, 0.10, z);
    h.rotation.y = -z * 1.45;
    h.rotation.z = 0.14;
    dsHemostats.add(h);
  });
  // Contoured 12 o'clock dorsal incision curve hugging the EXACT dorsal curve of the prepuce (zero floating box!)
  const dsLineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.305, 0),
    new THREE.Vector3(0.28, 0.342, 0),
    new THREE.Vector3(0.52, 0.312, 0),
    new THREE.Vector3(0.68, 0.195, 0),
  ]);
  const dsLine = new THREE.Mesh(
    new THREE.TubeGeometry(dsLineCurve, 20, 0.008, 8, false),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  const dsScissors = makeSurgicalScissors();
  dsScissors.position.set(0.46, 0.36, 0);
  dsScissors.rotation.z = 0.22;
  dsScissors.visible = false;
  dsGroup.add(dsHemostats, dsLine, dsScissors);
  trainer.add(dsGroup);

  // METHOD 3: SLEEVE RESECTION — Dual contoured circumferential ink lines + #15 scalpel + separated resecting sleeve band
  const srGroup = new THREE.Group();
  const srInkProx = new THREE.Mesh(new THREE.TorusGeometry(0.276, 0.007, 8, 44), inkMat);
  srInkProx.rotation.y = Math.PI / 2;
  srInkProx.scale.set(1.03, 0.96, 1);
  srInkProx.position.set(-0.12, 0, 0);

  const srInkDist = new THREE.Mesh(new THREE.TorusGeometry(0.346, 0.007, 8, 44), inkMat);
  srInkDist.rotation.y = Math.PI / 2;
  srInkDist.scale.set(1.03, 0.96, 1);
  srInkDist.position.set(0.18, 0, 0);

  const srScalpel = makeScalpel();
  srScalpel.position.set(-0.08, 0.38, 0.06);
  srScalpel.rotation.z = -1.25;

  // Resected skin sleeve lifting cleanly dorsally off the exposed Dartos bed during Stage 2!
  const srLiftingSleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.305, 0.285, 0.24, 32, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    prepMat
  );
  srLiftingSleeve.rotation.z = -Math.PI / 2;
  srLiftingSleeve.position.set(0.02, 0.08, 0);
  srLiftingSleeve.visible = false;
  srGroup.add(srInkProx, srInkDist, srScalpel, srLiftingSleeve);
  trainer.add(srGroup);

  // METHOD 4: PLASTIBELL RING — Protective dome sitting cleanly between glans (0.296) & outer draped prepuce (0.362)!
  const pbGroup = new THREE.Group();
  const pbBell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.312, 0.56, 36, 1, true), bellMat);
  pbBell.rotation.z = -Math.PI / 2;
  pbBell.position.set(0.34, 0, 0);
  // Groove collar marker on bell
  const pbGroove = new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.010, 10, 40), bellMat);
  pbGroove.rotation.y = Math.PI / 2;
  pbGroove.position.set(0.26, 0, 0);
  // Silk ligature tie seated cleanly OUTSIDE the cinched prepuce groove (r=0.338 -> ZERO buried tie!)
  const pbTie = new THREE.Mesh(new THREE.TorusGeometry(0.338, 0.014, 10, 44), sutureMat);
  pbTie.rotation.y = Math.PI / 2;
  pbTie.scale.set(1.02, 0.96, 1);
  pbTie.position.set(0.26, 0, 0);
  const pbHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 12), bellMat);
  pbHandle.rotation.z = -Math.PI / 2;
  pbHandle.position.set(0.84, 0, 0);
  pbGroup.add(pbBell, pbGroove, pbTie, pbHandle);
  trainer.add(pbGroup);

  // METHOD 5: GOMCO CLAMP — Protective stainless bell + BASEPLATE WITH REAL CIRCULAR APERTURE HOLE (ZERO plate clipping!)
  const gmGroup = new THREE.Group();
  const gmBell = new THREE.Mesh(new THREE.SphereGeometry(0.312, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.65), steelMat);
  gmBell.rotation.z = -Math.PI / 2;
  gmBell.scale.set(1.0, 1.32, 1.0);
  gmBell.position.set(0.34, 0, 0);

  const gmStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.48, 16), steelMat);
  gmStem.rotation.z = -Math.PI / 2;
  gmStem.position.set(0.76, 0, 0);

  // Authentic Gomco Baseplate WITH a circular aperture hole (r = 0.345) so prepuce passes cleanly through!
  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.34, -0.44);
  plateShape.lineTo(0.34, -0.44);
  plateShape.lineTo(0.34, 0.52);
  plateShape.lineTo(-0.34, 0.52);
  plateShape.closePath();
  const plateHole = new THREE.Path();
  plateHole.absarc(0, 0, 0.305, 0, Math.PI * 2, true);
  plateShape.holes.push(plateHole);

  const gmPlate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(plateShape, { depth: 0.042, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }),
    steelMat
  );
  gmPlate.rotation.y = Math.PI / 2;
  gmPlate.position.set(0.46, 0, 0);

  const gmArm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.052, 0.11), darkSteelMat);
  gmArm.position.set(0.76, 0.38, 0);
  const gmNut = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.14, 16), steelMat);
  gmNut.position.set(0.96, 0.45, 0);

  const gmScalpel = makeScalpel();
  gmScalpel.position.set(0.54, 0.24, 0.14);
  gmScalpel.rotation.z = -Math.PI * 0.5;
  gmScalpel.visible = false;

  gmGroup.add(gmBell, gmStem, gmPlate, gmArm, gmNut, gmScalpel);
  trainer.add(gmGroup);

  // METHOD 6: WHO SHANGRING & ZSR CIRCULAR STAPLER — Spacious housing (r=0.41) clearing glans & prepuce + titanium micro-staples!
  const zsrGroup = new THREE.Group();
  const zsrInnerBell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.316, 0.52, 36, 1, true), stWhite);
  zsrInnerBell.rotation.z = -Math.PI / 2;
  zsrInnerBell.position.set(0.28, 0, 0);

  const staplerShell = new THREE.Group();
  const bodyCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.41, 0.78, 36), stWhite);
  bodyCyl.rotation.z = -Math.PI / 2;
  bodyCyl.position.set(0.42, 0, 0);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 24), stRed);
  knob.rotation.z = -Math.PI / 2;
  knob.position.set(0.92, 0, 0);
  [-1, 1].forEach((s) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.058, 0.068), stRed);
    h.position.set(0.76, s * 0.36, 0);
    h.rotation.z = s * 0.32;
    staplerShell.add(h);
  });
  staplerShell.add(bodyCyl, knob);

  // Fired ZSR White Silicone Compression Ring + 16 Metallic Titanium Micro-Staples (Stage 3!)
  const zsrStapleRing = new THREE.Group();
  const siliconeRing = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.018, 10, 44), stWhite);
  siliconeRing.rotation.y = Math.PI / 2;
  siliconeRing.scale.set(1.02, 0.96, 1);
  siliconeRing.position.set(-0.12, 0, 0);
  zsrStapleRing.add(siliconeRing);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const staple = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.008), steelMat);
    staple.position.set(-0.12, Math.sin(a) * 0.282, Math.cos(a) * 0.292);
    staple.rotation.x = a;
    zsrStapleRing.add(staple);
  }
  zsrStapleRing.visible = false;

  zsrGroup.add(zsrInnerBell, staplerShell, zsrStapleRing);
  trainer.add(zsrGroup);

  // =========================================================================
  // 5. CLEAN NON-OVERLAPPING CLINICAL PINS
  // =========================================================================
  const addPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    root.add(p);
    return p;
  };
  addPin('DPNB (10 & 2 o’clock — Plain Lidocaine)', [-0.36, 0.68, 0.16], [-0.80, 0.26, 0.08], '#06b6d4', 'dorsal_nvb');
  addPin('5 mm Inner Mucosal Cuff', [-0.18, 0.56, 0.18], [-0.28, 0.26, 0.08], '#be123c', 'prepuce');
  addPin('Protected Glans & Corona', [-0.08, -0.52, 0.18], [0.22, 0.02, 0.06], '#0369a1', 'glans');
  const pinSpec = addPin('Surgical Field / Specimen', [0.88, 0.50, 0.20], [0.48, 0.18, 0.10], '#d97706', 'prepuce');

  function syncScene() {
    const m = state.methodId;
    const s = state.stage; // 0, 1, 2, 3, 4

    // Hide all prepuce & tool variants first (GUARANTEES ZERO SIMULTANEOUS OVERLAP!)
    prepuceIntact.visible = false;
    prepuceTraction.visible = false;
    prepuceDorsalSlit.visible = false;
    prepucePlastibell.visible = false;
    prepucePlastibellTrim.visible = false;
    prepuceGomco.visible = false;
    prepuceRetracted.visible = false;
    sleeveDartosBed.visible = false;

    dpnbGroup.visible = s === 0;
    fgGroup.visible = false;
    dsGroup.visible = false;
    srGroup.visible = false;
    pbGroup.visible = false;
    gmGroup.visible = false;
    zsrGroup.visible = false;
    sutureGroup.visible = false;

    if (s === 0) {
      // Stage 1: WHO Pre-Op & DPNB Anesthesia — intact continuous prepuce (zero pink cuff bleed!)
      prepuceIntact.visible = true;
      cuff.visible = false;
    } else if (s === 4) {
      // Stage 5: Healed Result — clean 5 mm inner mucosal cuff & exposed glans!
      cuff.visible = true;
    } else if (m === 'forceps_guided') {
      if (s === 1 || s === 2) {
        prepuceTraction.visible = true;
        cuff.visible = false;
        fgGroup.visible = true;
        fgScalpel.visible = s === 2;
      } else {
        cuff.visible = true;
        sutureGroup.visible = true;
      }
    } else if (m === 'dorsal_slit') {
      if (s === 1) {
        prepuceIntact.visible = true;
        cuff.visible = false;
        dsGroup.visible = true;
        dsHemostats.visible = true;
        dsLine.visible = true;
        dsScissors.visible = false;
      } else if (s === 2) {
        prepuceDorsalSlit.visible = true;
        cuff.visible = false;
        dsGroup.visible = true;
        dsHemostats.visible = false;
        dsLine.visible = false;
        dsScissors.visible = true;
      } else {
        cuff.visible = true;
        sutureGroup.visible = true;
      }
    } else if (m === 'sleeve_resection') {
      if (s === 1) {
        prepuceIntact.visible = true;
        cuff.visible = false;
        srGroup.visible = true;
        srInkProx.visible = true;
        srInkDist.visible = true;
        srScalpel.visible = false;
        srLiftingSleeve.visible = false;
      } else if (s === 2) {
        prepuceIntact.visible = false;
        cuff.visible = true;
        sleeveDartosBed.visible = true;
        srGroup.visible = true;
        srInkProx.visible = true;
        srInkDist.visible = false;
        srScalpel.visible = true;
        srLiftingSleeve.visible = true;
      } else {
        cuff.visible = true;
        sutureGroup.visible = true;
      }
    } else if (m === 'plastibell') {
      pbGroup.visible = true;
      if (s === 1) {
        prepucePlastibell.visible = true;
        cuff.visible = false;
        pbTie.visible = false;
        pbHandle.visible = true;
      } else if (s === 2) {
        prepucePlastibell.visible = true;
        cuff.visible = false;
        pbTie.visible = true;
        pbHandle.visible = true;
      } else {
        prepucePlastibellTrim.visible = true;
        cuff.visible = false;
        pbTie.visible = true;
        pbHandle.visible = false;
      }
    } else if (m === 'gomco_mogen') {
      gmGroup.visible = true;
      prepuceGomco.visible = true;
      cuff.visible = false;
      gmPlate.visible = s >= 2;
      gmArm.visible = s >= 2;
      gmNut.visible = s >= 2;
      gmScalpel.visible = s === 3;
    } else if (m === 'shangring_stapler') {
      zsrGroup.visible = true;
      if (s === 1) {
        prepuceRetracted.visible = true;
        cuff.visible = true;
        zsrInnerBell.visible = true;
        staplerShell.visible = false;
        zsrStapleRing.visible = false;
      } else if (s === 2) {
        prepuceIntact.visible = true;
        cuff.visible = false;
        zsrInnerBell.visible = false;
        staplerShell.visible = true;
        zsrStapleRing.visible = false;
      } else {
        cuff.visible = true;
        zsrInnerBell.visible = false;
        staplerShell.visible = false;
        zsrStapleRing.visible = true;
      }
    }

    specimenGroup.visible = s >= 3 && m !== 'gomco_mogen';
    if (s >= 3 && specimenGroup.visible) {
      pinSpec.userData.anchorLocal.set(0.68, -0.72, 0.56);
    } else {
      pinSpec.userData.anchorLocal.set(0.50, 0.16, 0.10);
    }
  }

  syncScene();

  return {
    root,
    state,
    defaultCamera: { pos: [0.22, 1.18, 3.10], target: [0.08, -0.02, 0.04] },
    presets: {
      or_view: { pos: [0.22, 1.18, 3.10], target: [0.08, -0.02, 0.04] },
      distal: { pos: [2.25, 0.55, 1.50], target: [0.14, 0.0, 0] },
      top: { pos: [0.08, 3.05, 0.45], target: [0.08, 0.0, 0] },
    },
    setMethod(id) {
      state.methodId = id;
      state.stage = 0;
      state.timer = 0;
      syncScene();
    },
    setStage(st) {
      state.stage = THREE.MathUtils.clamp(Math.round(st), 0, 4);
      state.timer = 0;
      syncScene();
    },
    setPlaying(val) {
      state.playing = Boolean(val);
      state.timer = 0;
    },
    update(dt, elapsed, onAutoStage) {
      if (state.playing) {
        state.timer += dt;
        if (state.timer >= 3.0) {
          state.timer = 0;
          state.stage = (state.stage + 1) % 5;
          syncScene();
          onAutoStage?.(state.stage);
        }
      }
    },
  };
}
