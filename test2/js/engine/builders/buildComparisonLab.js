import * as THREE from 'three';
import { CIRCUMCISION_STYLES } from '../../data/clinicalData.js?v=12';
import { getClinicalTextures } from '../textures.js?v=10';
import { makeClinicalPin } from '../labels.js?v=12';
import {
  createAnatomicalGlansGeometry,
  createAnatomicalShaftGeometry,
  createAnatomicalPrepuceGeometry,
  createAnatomicalFrenulumGeometry,
  createAnatomicalScrotumGeometry,
} from '../anatomyGeometry.js?v=16';

function tagTree(obj, label, structKey) {
  obj.userData.anatomyLabel = label;
  obj.userData.structKey = structKey;
  obj.traverse((c) => {
    if (c.isMesh) {
      c.userData.anatomyLabel = label;
      c.userData.structKey = structKey;
    }
  });
}

/**
 * TAB 2: DOCTOR-GRADE INTACT vs. CIRCUMCISED + DEDICATED VENTRAL FORESKIN & FRENULUM EXAM
 * Sub-views:
 *  - 'side_by_side': Side-by-side Uncircumcised (Intact) vs. Circumcised (4 Cut Styles + Meatal Stenosis + Scarring + Fascial Window)
 *  - 'frenulum_exam': Dedicated Ventral Penis + Foreskin + Frenulum Clinical Exam (matches user's ventral clinical photo!)
 *    highlighting Glans of Penis, External Urethral Opening, Triangular Frenulum Web, Tenting Foreskin (Outer + Inner Mucosa),
 *    Ventral Shaft / Bulbospongiosus region, and Bilobed Scrotum!
 */
export function buildComparisonLab({ onSelect }) {
  const root = new THREE.Group();
  root.name = 'ComparisonLabRoot';
  const tex = getClinicalTextures();

  const state = {
    viewMode: 'side_by_side', // 'side_by_side' | 'frenulum_exam'
    retraction: 0.0,
    ventralTent: 0.85, // 0..1 foreskin retraction & frenulum tension in Ventral Frenulum Exam
    frenulumCondition: 'normal', // 'normal' | 'breve' (Frenulum Breve — Tight Short Frenulum)
    styleId: 'low_tight',
    frenulumPreserved: true,
    fasciaCutaway: false,
    clinicalVariant: 'normal',
  };

  // Sub-scene containers
  const sideBySideGroup = new THREE.Group();
  const frenulumExamGroup = new THREE.Group();
  frenulumExamGroup.visible = false;
  root.add(sideBySideGroup, frenulumExamGroup);

  // Realistic Subsurface-Sheen Medical Atlas PBR Materials
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ae92,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.011,
    roughness: 0.56,
    sheen: 0.36,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffc7b5),
  });
  const baseContourMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8a68a,
    map: tex.skin,
    roughness: 0.64,
    sheen: 0.25,
    sheenColor: new THREE.Color(0xffcbb8),
  });
  const scrotumMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc9379,
    map: tex.scrotum,
    bumpMap: tex.scrotumBump,
    bumpScale: 0.022,
    roughness: 0.64,
    sheen: 0.28,
    sheenColor: new THREE.Color(0xf6b8a2),
  });
  const moistGlansMat = new THREE.MeshPhysicalMaterial({
    color: 0xd98794,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.004,
    roughness: 0.26,
    clearcoat: 0.36,
    clearcoatRoughness: 0.22,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffb5c2),
  });
  const dryGlansMat = new THREE.MeshPhysicalMaterial({
    color: 0xd19296,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.007,
    roughness: 0.58,
    clearcoat: 0.04,
    sheen: 0.28,
    sheenColor: new THREE.Color(0xf4b6be),
  });
  const innerMucosaMat = new THREE.MeshPhysicalMaterial({
    color: 0xe299a2,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.004,
    roughness: 0.34,
    clearcoat: 0.22,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xffc0cb),
    side: THREE.DoubleSide,
  });
  const scarMat = new THREE.MeshPhysicalMaterial({ color: 0xb26d74, bumpMap: tex.skinBump, bumpScale: 0.014, roughness: 0.54 });
  const prepuceMat = new THREE.MeshPhysicalMaterial({
    color: 0xdeac90,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.012,
    roughness: 0.54,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc8b6),
    side: THREE.DoubleSide,
  });
  const frenMat = new THREE.MeshPhysicalMaterial({
    color: 0xe09a8e,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.006,
    roughness: 0.36,
    clearcoat: 0.18,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc9be),
    side: THREE.DoubleSide,
  });
  const examGlansMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc938c,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.005,
    roughness: 0.30,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc0c4),
  });
  const meatusInnerMat = new THREE.MeshStandardMaterial({ color: 0x6d1f2f, roughness: 0.5 });

  // =========================================================================
  // VIEW A: SIDE-BY-SIDE UNCIRCUMCISED vs. CIRCUMCISED (Clean floating 360° studio view — zero obstructing pedestals!)
  // =========================================================================

  function buildExternalUnit({ isCircumcised }) {
    const unit = new THREE.Group();

    const pubicShape = new THREE.Shape();
    pubicShape.moveTo(-0.56, 0.32);
    pubicShape.quadraticCurveTo(0, 0.58, 0.56, 0.32);
    pubicShape.quadraticCurveTo(0.68, 0.08, 0.50, -0.18);
    pubicShape.quadraticCurveTo(0, -0.34, -0.50, -0.18);
    pubicShape.quadraticCurveTo(-0.68, 0.08, -0.56, 0.32);
    const pubicPlaque = new THREE.Mesh(
      new THREE.ExtrudeGeometry(pubicShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.10, bevelSize: 0.08, bevelSegments: 5 }),
      baseContourMat
    );
    pubicPlaque.position.set(0, 0.08, -0.44);
    unit.add(pubicPlaque);

    const scrotum = new THREE.Mesh(createAnatomicalScrotumGeometry({ width: 0.58, height: 0.94, depth: 0.30 }), scrotumMat);
    scrotum.position.set(0, -0.44, -0.20);
    tagTree(scrotum, 'Bilobed Scrotum (Right & Left Testicles · Median Raphe)', 'testis');
    unit.add(scrotum);

    const rootBlend = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 18), skinMat);
    rootBlend.scale.set(1.06, 0.95, 1.05);
    rootBlend.position.set(0, 0.14, -0.14);
    unit.add(rootBlend);

    // ~90° anatomical angle between hanging bilobed scrotum and forward-projecting penile shaft
    // so ventral shaft, corona & Frenulum are 100% unobstructed when viewing from below or rotating 360°!
    const penileAxis = new THREE.Group();
    penileAxis.position.set(0, 0.14, 0.14);
    penileAxis.rotation.x = -Math.PI * 0.45;
    unit.add(penileAxis);

    const shaftMesh = new THREE.Mesh(
      createAnatomicalShaftGeometry({ topRadius: 0.285, botRadius: 0.242, yTop: 0.44, yBot: -0.44, capTop: false }),
      skinMat
    );
    tagTree(shaftMesh, 'Penile Shaft Skin (Corpora Cavernosa & Median Raphe)', 'dorsal_nvb');
    penileAxis.add(shaftMesh);

    // Sculpted Glans with carved recessed vertical External Urethral Meatus (zero protruding nub!)
    const glans = new THREE.Mesh(
      createAnatomicalGlansGeometry({ baseRadius: 0.242, coronaRadius: 0.296, length: 0.62 }),
      isCircumcised ? dryGlansMat : moistGlansMat
    );
    glans.position.set(0, -0.32, 0);
    tagTree(
      glans,
      isCircumcised
        ? 'Glans Penis — Circumcised (Dry, Mildly Keratinized Surface)'
        : 'Glans Penis — Intact (Moist, Smooth Non-Keratinized Mucosa)',
      'glans'
    );
    penileAxis.add(glans);

    // Subtle dark recessed shadow inside carved vertical meatus slit
    const meatusShadow = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.068, 0.012), meatusInnerMat);
    meatusShadow.position.set(0, -0.892, -0.056);
    meatusShadow.rotation.x = 0.35;
    tagTree(meatusShadow, 'External Urethral Opening (Meatus)', 'urethra');
    penileAxis.add(meatusShadow);

    // Sculpted Organic Ventral Frenulum ridge clearly visible on unobstructed underside (90° angle above scrotum!)
    const frenulum = new THREE.Mesh(
      createAnatomicalFrenulumGeometry({ glansRadius: 0.242, glansLength: 0.62, retraction: 0.92, ventralTent: 0.78, shaftRadius: 0.246 }),
      frenMat
    );
    frenulum.position.set(0, -0.32, 0);
    tagTree(frenulum, 'Ventral Frenulum (Elastic Midline Mucosal Tether Band & Frenular Artery)', 'prepuce');
    penileAxis.add(frenulum);

    // Optional Dorsal Penile Fascial Cutaway Window (Plate 3)
    const cutaway = new THREE.Group();
    cutaway.visible = false;
    const winBg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248, 0.248, 0.40, 28, 1, true, -0.46, 0.92),
      new THREE.MeshPhysicalMaterial({ color: 0xa93c54, map: tex.cavernosa, roughness: 0.38, side: THREE.DoubleSide })
    );
    winBg.position.y = -0.02;
    const bucksLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.258, 0.258, 0.30, 28, 1, true, -0.40, 0.80),
      new THREE.MeshPhysicalMaterial({ color: 0xbfe4f7, roughness: 0.32, transparent: true, opacity: 0.74, side: THREE.DoubleSide })
    );
    bucksLayer.position.y = 0.03;
    const dartosLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.268, 0.268, 0.18, 28, 1, true, -0.34, 0.68),
      new THREE.MeshPhysicalMaterial({ color: 0xd98570, roughness: 0.5, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    dartosLayer.position.y = 0.10;
    const dVein = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.40, 10), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.28 }));
    dVein.position.set(0, -0.02, 0.256);
    cutaway.add(winBg, bucksLayer, dartosLayer, dVein);
    [-1, 1].forEach((s) => {
      const dArt = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.40, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 }));
      dArt.position.set(s * 0.042, -0.02, 0.252);
      const dNrv = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.40, 10), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 }));
      dNrv.position.set(s * 0.080, -0.02, 0.244);
      cutaway.add(dArt, dNrv);
    });
    tagTree(cutaway, 'Penile Fascial Cutaway (Skin → Dartos → Buck’s → Dorsal NVB)', 'dorsal_nvb');
    penileAxis.add(cutaway);

    return { unit, penileAxis, shaftMesh, glans, meatusShadow, frenulum, cutaway };
  }

  const intact = buildExternalUnit({ isCircumcised: false });
  intact.unit.position.set(-1.02, 0.12, 0);
  sideBySideGroup.add(intact.unit);

  const intactPrepuceHolder = new THREE.Group();
  intactPrepuceHolder.position.set(0, -0.32, 0);
  intact.penileAxis.add(intactPrepuceHolder);
  let intactPrepuceMesh = null;

  const circ = buildExternalUnit({ isCircumcised: true });
  circ.unit.position.set(1.02, 0.12, 0);
  sideBySideGroup.add(circ.unit);

  const cuffHolder = new THREE.Group();
  circ.penileAxis.add(cuffHolder);
  let mucosalCuffMesh = null;

  const scarLine = new THREE.Mesh(new THREE.TorusGeometry(0.250, 0.009, 14, 48), scarMat);
  scarLine.rotation.x = Math.PI / 2;
  scarLine.scale.set(1.02, 0.95, 1);
  scarLine.position.set(0, -0.18, 0);
  tagTree(scarLine, 'Circumcision Scar Line (Skin-to-Mucosa Anastomosis)', 'prepuce');
  circ.penileAxis.add(scarLine);

  // Prominent Hypertrophic Scar Suture-Track Ring (visible when clinicalVariant === 'prominent_scar')
  const prominentScarGroup = new THREE.Group();
  prominentScarGroup.visible = false;
  const hyperMat = new THREE.MeshPhysicalMaterial({ color: 0x9b4d5a, bumpMap: tex.skinBump, bumpScale: 0.024, roughness: 0.42 });
  const stitchTrackMat = new THREE.MeshStandardMaterial({ color: 0x7c3642, roughness: 0.50 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const nod = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), hyperMat);
    nod.scale.set(1.1, 0.72, 1.0);
    nod.position.set(Math.cos(a) * 0.255, 0, Math.sin(a) * 0.238);
    const track = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.055, 6), stitchTrackMat);
    track.position.set(Math.cos(a) * 0.258, 0, Math.sin(a) * 0.241);
    prominentScarGroup.add(nod, track);
  }
  tagTree(prominentScarGroup, 'Prominent / Hypertrophic Circumcision Scar (Fibrotic Suture-Track Ridge)', 'prepuce');
  circ.penileAxis.add(prominentScarGroup);

  // Clinical Meatal Stenosis 3D Pathology (visible when clinicalVariant === 'meatal_stenosis'):
  // Chalky-pale fibrotic ventral meatal web + inflamed peri-meatal meatitis halo + pinhole orifice + upward deflected stream arc!
  const meatalStenosisGroup = new THREE.Group();
  meatalStenosisGroup.position.set(0, -0.922, -0.022);
  meatalStenosisGroup.visible = false;

  const meatitisHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.014, 12, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xbe123c, roughness: 0.34, clearcoat: 0.28, transparent: true, opacity: 0.72 })
  );
  meatitisHalo.rotation.x = Math.PI * 0.5 + 0.28;
  meatitisHalo.scale.set(0.82, 1.15, 0.7);

  const fibroticWeb = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 20, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xf1ece9, roughness: 0.48, clearcoat: 0.14 })
  );
  fibroticWeb.scale.set(0.74, 0.45, 0.92);
  fibroticWeb.position.set(0, 0.004, -0.012);

  const pinholeDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.010, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b0a14, roughness: 0.65 })
  );
  pinholeDot.position.set(0, -0.016, 0.008);

  // Delicate clinical urinary stream trajectory indicator showing classic narrow upwardly-deflected stream!
  const deflectedJet = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.018, 0.010),
        new THREE.Vector3(0, -0.18, 0.075),
        new THREE.Vector3(0, -0.34, 0.165),
      ]),
      20,
      0.0065,
      8,
      false
    ),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.75 })
  );
  meatalStenosisGroup.add(meatitisHalo, fibroticWeb, pinholeDot, deflectedJet);
  tagTree(meatalStenosisGroup, 'Meatal Stenosis — Pale Fibrotic Ventral Web, Pinhole Orifice & Upwardly Deflected Narrow Stream', 'urethra');
  circ.penileAxis.add(meatalStenosisGroup);

  const addSidePin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    sideBySideGroup.add(p);
    return p;
  };

  root.updateMatrixWorld(true);
  const wIntact = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(intact.penileAxis.matrixWorld).toArray();
  const wCirc = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(circ.penileAxis.matrixWorld).toArray();

  addSidePin('UNCIRCUMCISED (Intact)', [-1.02, 0.86, 0.24], wIntact(0, 0.06, 0.27), '#0f766e', 'prepuce');
  addSidePin('Intact Prepuce', [-1.36, -0.14, 0.72], wIntact(-0.18, -0.24, 0.22), '#0f766e', 'prepuce');
  addSidePin('Bilobed Scrotum (2 Testes)', [-1.26, -0.84, -0.08], [-1.06, -0.44, -0.02], '#b45309', 'testis');

  addSidePin('CIRCUMCISED (Exposed)', [1.02, 0.86, 0.24], wCirc(0, 0.06, 0.27), '#0369a1', 'glans');
  const pinScar = addSidePin('Scar Line (High/Low)', [1.40, 0.42, 0.46], wCirc(0, -0.18, 0.25), '#be123c', 'prepuce');
  const pinInnerCuff = addSidePin('Inner Foreskin', [1.42, 0.06, 0.56], wCirc(0, -0.25, 0.24), '#d97706', 'prepuce');
  addSidePin('Corona & Sulcus', [1.40, -0.30, 0.68], wCirc(0.14, -0.44, 0.22), '#0369a1', 'glans');
  addSidePin('Glans & Meatus', [1.34, -0.72, 0.86], wCirc(0, -0.92, -0.05), '#0284c7', 'urethra');

  // =========================================================================
  // VIEW B: DEDICATED VENTRAL PENIS, FORESKIN & FRENULUM CLINICAL EXAM
  // Natural upright-right clinical posture (matching urology reference atlas) — FULL 360° ORBIT, ZERO WHITE PLATE!
  // =========================================================================
  const examStage = new THREE.Group();
  examStage.position.set(0, -0.04, 0);
  frenulumExamGroup.add(examStage);

  // Smooth anatomical perineal / pubic soft-tissue transition tucked cleanly behind penoscrotal junction
  const examBodyMount = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 32, 24),
    baseContourMat
  );
  examBodyMount.scale.set(0.95, 1.02, 0.72);
  examBodyMount.position.set(-0.28, -0.28, -0.32);
  tagTree(examBodyMount, 'Suprapubic & Perineal Soft Tissue Base', 'pelvic_body');
  examStage.add(examBodyMount);

  // Hanging Bilobed Scrotum positioned naturally inferiorly below the ventral shaft base!
  const examScrotum = new THREE.Mesh(createAnatomicalScrotumGeometry({ width: 0.56, height: 0.90, depth: 0.44 }), scrotumMat);
  examScrotum.position.set(-0.20, -0.62, -0.08);
  examScrotum.rotation.set(0.16, 0.12, -0.06);
  tagTree(examScrotum, 'Scrotum (Bilobed · Paired Testes & Median Raphe)', 'testis');
  examStage.add(examScrotum);

  // Ventral Bulbospongiosus / Corpus Spongiosum junction smoothly enveloping the proximal shaft base (ZERO cut edge!)
  const examBulbo = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 28, 20),
    skinMat
  );
  examBulbo.scale.set(1.14, 1.24, 1.12);
  examBulbo.position.set(-0.08, -0.30, -0.02);
  tagTree(examBulbo, 'Bulbospongiosus Muscle Region & Corpus Spongiosum', 'perineal_muscles');
  examStage.add(examBulbo);

  // Upright-Angled Ventral-Facing Penis Specimen (matching Picture 3 clinical angle):
  // rotation.x = Math.PI - 0.16 flips local -Y (glans) -> +Y (UP) & local -Z (ventral) -> +Z (FRONT CAMERA!)
  // rotation.z = +0.34 tilts glans cleanly UP-RIGHT while proximal shaft base descends DOWN-LEFT seamlessly into bulbospongiosus & scrotum!
  const examPenis = new THREE.Group();
  examPenis.position.set(0.10, 0.24, 0.08);
  examPenis.rotation.set(Math.PI - 0.16, 0, 0.34);
  examStage.add(examPenis);

  const examShaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.315, botRadius: 0.256, yTop: 0.86, yBot: -0.34, capTop: false, looseFolds: 0.25 }),
    skinMat
  );
  tagTree(examShaft, 'Ventral Penile Shaft, Median Raphe & Corpus Spongiosum', 'corpus_spongiosum');
  examPenis.add(examShaft);

  // Subtle anatomical Ventral Median Raphe tracing cleanly along the ventral midline of the shaft toward the frenulum
  const rapheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.68, -0.302),
    new THREE.Vector3(0, 0.36, -0.280),
    new THREE.Vector3(0, 0.14, -0.264),
  ]);
  const examRaphe = new THREE.Mesh(
    new THREE.TubeGeometry(rapheCurve, 18, 0.006, 8, false),
    new THREE.MeshStandardMaterial({ color: 0xc58672, roughness: 0.62 })
  );
  tagTree(examRaphe, 'Ventral Penile Median Raphe (Embryologic Fusion Seam)', 'corpus_spongiosum');
  examPenis.add(examRaphe);

  const examGlans = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.268, coronaRadius: 0.332, length: 0.72 }),
    examGlansMat
  );
  examGlans.position.set(0, -0.18, 0);
  tagTree(examGlans, 'Glans of Penis (Ventral Lobes & Frenular V-Notch)', 'glans');
  examPenis.add(examGlans);

  const examMeatus = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.085, 0.015), meatusInnerMat);
  examMeatus.position.set(0, -0.845, -0.068);
  examMeatus.rotation.x = 0.35;
  tagTree(examMeatus, 'External Urethral Opening (Meatus)', 'urethra');
  examPenis.add(examMeatus);

  // Dynamic Retracted Corrugated Foreskin + Continuous Organic Midline Frenulum Band!
  const examPrepuceHolder = new THREE.Group();
  examPrepuceHolder.position.set(0, -0.18, 0);
  examPenis.add(examPrepuceHolder);
  let examOuterPrepuce = null;
  let examInnerMucosa = null;
  let examFrenulum = null;
  let examFrenArtery = null;

  const addExamPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    frenulumExamGroup.add(p);
    return p;
  };

  // Compute exact world-space anatomical anchor coordinates directly from examPenis.matrixWorld (sub-mm precision!)
  frenulumExamGroup.updateMatrixWorld(true);
  const wExam = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(examPenis.matrixWorld).toArray();

  addExamPin('External Urethral Opening', [0.98, 0.88, 0.24], wExam(0, -0.84, -0.08), '#0284c7', 'urethra');
  addExamPin('Glans of Penis (Ventral)', [-0.94, 0.78, 0.24], wExam(-0.14, -0.54, -0.22), '#0369a1', 'glans');
  addExamPin('Frenulum & Frenular Artery', [-0.98, 0.36, 0.32], wExam(0, -0.28, -0.27), '#be123c', 'prepuce');
  addExamPin('Retracted Foreskin Folds', [1.02, 0.26, 0.32], wExam(0.18, 0.02, -0.26), '#0f766e', 'prepuce');
  addExamPin('Ventral Shaft & Median Raphe', [1.00, -0.20, 0.24], wExam(0.02, 0.36, -0.28), '#b91c1c', 'corpus_spongiosum');
  addExamPin('Scrotum (Bilobed)', [-0.96, -0.62, 0.14], [-0.20, -0.64, 0.26], '#b45309', 'testis');

  function syncVentralExam() {
    if (examOuterPrepuce) { examPrepuceHolder.remove(examOuterPrepuce); examOuterPrepuce.geometry.dispose(); }
    if (examInnerMucosa) { examPrepuceHolder.remove(examInnerMucosa); examInnerMucosa.geometry.dispose(); }
    if (examFrenulum) { examPrepuceHolder.remove(examFrenulum); examFrenulum.geometry.dispose(); }
    if (examFrenArtery) { examPrepuceHolder.remove(examFrenArtery); examFrenArtery.geometry.dispose(); }

    const tent = state.ventralTent; // 0 = relaxed partial coverage, 1 = fully retracted behind corona (taut frenulum!)
    const isBreve = state.frenulumCondition === 'breve';
    const retr = THREE.MathUtils.lerp(0.28, isBreve ? 0.84 : 0.96, tent);
    const effectiveTension = isBreve ? Math.min(1.0, tent * 1.35 + 0.15) : tent;

    // In Frenulum Breve (Tight Short Frenulum), retraction pulls distal glans slightly ventrally (classic ventral chordee sign!)
    const chordeeTilt = isBreve ? Math.max(0, tent - 0.25) * 0.22 : 0;
    examGlans.rotation.x = chordeeTilt;
    examMeatus.position.set(0, -0.845 + chordeeTilt * 0.06, -0.068 - chordeeTilt * 0.14);
    examMeatus.rotation.x = 0.35 + chordeeTilt;

    // Blanching taut pale-pink mucosa in Frenulum Breve under tension vs. healthy rosy elastic frenulum!
    frenMat.color.setHex(isBreve && tent > 0.35 ? 0xf2cfc9 : 0xe09a8e);

    // Retracted corrugated circumferential foreskin folds gathered cleanly behind the corona, tethered ventrally at the frenulum!
    examOuterPrepuce = new THREE.Mesh(
      createAnatomicalPrepuceGeometry({
        shaftRadius: 0.274,
        glansMaxRadius: 0.356,
        glansLength: 0.72,
        retraction: retr,
        apertureFactor: 1.0,
        ventralTent: effectiveTension,
        corrugatedFolds: true,
      }),
      prepuceMat
    );
    tagTree(examOuterPrepuce, 'Foreskin (Prepuce) — Retracted Cutaneous & Inner Mucosal Folds', 'prepuce');

    // Subtle rosy inner preputial mucosal collar sealing cleanly into the oblique coronal sulcus (zero white gap!)
    examInnerMucosa = new THREE.Mesh(
      createAnatomicalShaftGeometry({
        topRadius: 0.268,
        botRadius: 0.244,
        yTop: 0.14,
        yBot: -0.16,
        capTop: false,
        looseFolds: 0.30 * tent,
        heightSegs: 16,
      }),
      innerMucosaMat
    );
    tagTree(examInnerMucosa, 'Inner Preputial Mucosa & Coronal Sulcus Junction', 'prepuce');

    // Continuous, organically rounded Ventral Frenulum band bridging retracted foreskin folds into the ventral glans V-notch!
    examFrenulum = new THREE.Mesh(
      createAnatomicalFrenulumGeometry({
        glansRadius: 0.268,
        glansLength: 0.72,
        retraction: retr,
        ventralTent: effectiveTension,
        shaftRadius: 0.274,
      }),
      frenMat
    );
    tagTree(
      examFrenulum,
      isBreve
        ? 'Frenulum Breve (Tight Shortened Mucosal Tether — Ventral Glans Deflection & Blanching on Retraction)'
        : 'Frenulum of Prepuce (Elastic Midline Mucosal Tether Band Connecting Inner Foreskin to Ventral Glans)',
      'prepuce'
    );

    // Delicate Frenular Artery landmark coursing smoothly inside the taut frenular ridge
    const artYTop = 0.12 + retr * 0.04;
    const artYMid = -0.14;
    const artYBot = -0.72 * 0.56;
    const artZCrest = -(0.268 * 0.88 + 0.016 + tent * 0.024);
    examFrenArtery = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, artYTop, -0.272),
          new THREE.Vector3(0, artYMid, artZCrest),
          new THREE.Vector3(0, artYBot, -0.268 * 0.76),
        ]),
        18,
        0.0042,
        8,
        false
      ),
      new THREE.MeshStandardMaterial({ color: 0xc93a47, roughness: 0.38, transparent: true, opacity: 0.55 })
    );
    tagTree(examFrenArtery, 'Frenular Artery (6 o’clock Surgical Hemostasis Landmark)', 'prepuce');

    examPrepuceHolder.add(examOuterPrepuce, examInnerMucosa, examFrenulum, examFrenArtery);
  }

  // =========================================================================
  // SIDE-BY-SIDE UPDATERS
  // =========================================================================
  function syncIntactRetraction() {
    if (intactPrepuceMesh) {
      intactPrepuceHolder.remove(intactPrepuceMesh);
      intactPrepuceMesh.geometry.dispose();
      intactPrepuceMesh = null;
    }
    const useCorrugated = state.retraction > 0.52;
    const geo = createAnatomicalPrepuceGeometry({
      shaftRadius: useCorrugated ? 0.252 : 0.272,
      glansMaxRadius: 0.354,
      glansLength: 0.62,
      retraction: state.retraction,
      apertureFactor: 1.0,
      ventralTent: useCorrugated ? 0.65 : 0.0,
      corrugatedFolds: useCorrugated,
    });
    intactPrepuceMesh = new THREE.Mesh(geo, prepuceMat);
    tagTree(intactPrepuceMesh, 'Intact Prepuce / Foreskin (Retractable Double-Layered Fold)', 'prepuce');
    intactPrepuceHolder.add(intactPrepuceMesh);
  }

  function syncCircStyle() {
    const style = CIRCUMCISION_STYLES.find((s) => s.id === state.styleId) || CIRCUMCISION_STYLES[0];
    const cuffH = style.scarPos;
    const looseAmt = style.slack > 0.1 ? 0.9 : 0.0;
    const ySplit = -0.32 + cuffH;
    const tFrac = THREE.MathUtils.clamp((0.44 - ySplit) / 0.76, 0, 1);
    const rSplit = THREE.MathUtils.lerp(0.285, 0.242, Math.pow(tFrac, 0.85));

    circ.shaftMesh.geometry.dispose();
    circ.shaftMesh.geometry = createAnatomicalShaftGeometry({
      topRadius: 0.285,
      botRadius: rSplit,
      yTop: 0.44,
      yBot: ySplit,
      capTop: false,
      looseFolds: looseAmt,
    });

    if (mucosalCuffMesh) {
      cuffHolder.remove(mucosalCuffMesh);
      mucosalCuffMesh.geometry.dispose();
      mucosalCuffMesh = null;
    }
    const cuffGeo = createAnatomicalShaftGeometry({
      topRadius: rSplit,
      botRadius: 0.236,
      yTop: ySplit,
      yBot: -0.45,
      capTop: false,
      looseFolds: looseAmt * 0.65,
      heightSegs: 20,
    });
    mucosalCuffMesh = new THREE.Mesh(cuffGeo, innerMucosaMat);
    tagTree(mucosalCuffMesh, `Remaining Inner Foreskin (${style.cuffMm} — ${style.name})`, 'prepuce');
    cuffHolder.add(mucosalCuffMesh);

    scarLine.position.y = ySplit;
    const scarR = rSplit / 0.250;
    const isProminent = state.clinicalVariant === 'prominent_scar';
    scarLine.scale.set(1.02 * scarR, 0.95 * scarR, isProminent ? 3.2 : 1.15);
    scarMat.color.setHex(isProminent ? 0x883543 : 0xb26d74);
    prominentScarGroup.visible = isProminent;
    prominentScarGroup.position.y = ySplit;
    prominentScarGroup.scale.set(scarR, 1.0, scarR);

    // Rebuild carved glans for Meatal Stenosis (pinhole narrowed meatus + pale fibrotic ventral web + deflected stream!)
    const isStenosis = state.clinicalVariant === 'meatal_stenosis';
    circ.glans.geometry.dispose();
    circ.glans.geometry = createAnatomicalGlansGeometry({
      baseRadius: 0.242,
      coronaRadius: 0.296,
      length: 0.62,
      meatalStenosis: isStenosis,
    });
    circ.meatusShadow.visible = !isStenosis;
    meatalStenosisGroup.visible = isStenosis;

    root.updateMatrixWorld(true);
    const scarWorld = new THREE.Vector3(0, ySplit, rSplit * 0.96).applyMatrix4(circ.penileAxis.matrixWorld);
    const cuffMidWorld = new THREE.Vector3(0, (-0.32 + ySplit) * 0.5, (rSplit + 0.244) * 0.48).applyMatrix4(circ.penileAxis.matrixWorld);
    pinScar.userData.anchorLocal.copy(scarWorld);
    pinInnerCuff.userData.anchorLocal.copy(cuffMidWorld);

    circ.frenulum.visible = state.frenulumPreserved;
  }

  function syncViewMode() {
    const isExam = state.viewMode === 'frenulum_exam';
    sideBySideGroup.visible = !isExam;
    frenulumExamGroup.visible = isExam;
    // Sync pin visibility cleanly so hidden sub-view pins never float on screen!
    sideBySideGroup.traverse((c) => { if (c.userData?.isPinLabel) c.userData.forceHidden = isExam; });
    frenulumExamGroup.traverse((c) => { if (c.userData?.isPinLabel) c.userData.forceHidden = !isExam; });
  }

  function syncCutaway() {
    intact.cutaway.visible = state.fasciaCutaway;
    circ.cutaway.visible = state.fasciaCutaway;
  }

  syncIntactRetraction();
  syncCircStyle();
  syncVentralExam();
  syncViewMode();
  syncCutaway();

  return {
    root,
    state,
    defaultCamera: { pos: [1.02, 0.96, 6.25], target: [0.16, -0.06, 0.28] },
    presets: {
      anterior: { pos: [1.02, 0.96, 6.25], target: [0.16, -0.06, 0.28] },
      side_90: { pos: [4.65, 0.04, 1.35], target: [0, -0.10, 0.24] },
      ventral: { pos: [0, -3.55, 3.30], target: [0, -0.04, 0.36] },
      intact_zoom: { pos: [-1.02, 0.35, 2.65], target: [-1.02, 0.08, 0.56] },
      circ_zoom: { pos: [1.02, 0.35, 2.65], target: [1.02, 0.08, 0.56] },
      meatus_zoom: { pos: [1.18, 0.14, 2.02], target: [1.02, 0.02, 0.94] },
      frenulum_close: { pos: [0.10, 0.24, 4.10], target: [0.06, 0.20, 0.04] },
    },
    setViewMode(m) {
      state.viewMode = m === 'frenulum_exam' ? 'frenulum_exam' : 'side_by_side';
      syncViewMode();
    },
    setVentralTent(val) {
      state.ventralTent = THREE.MathUtils.clamp(Number(val) || 0, 0, 1);
      syncVentralExam();
    },
    setFrenulumCondition(cond) {
      state.frenulumCondition = cond === 'breve' ? 'breve' : 'normal';
      syncVentralExam();
    },
    setRetraction(val) {
      state.retraction = THREE.MathUtils.clamp(Number(val) || 0, 0, 1);
      syncIntactRetraction();
    },
    setStyle(styleId) {
      state.styleId = styleId;
      syncCircStyle();
    },
    setFrenulumPreserved(val) {
      state.frenulumPreserved = Boolean(val);
      syncCircStyle();
    },
    setFasciaCutaway(val) {
      state.fasciaCutaway = Boolean(val);
      syncCutaway();
    },
    setClinicalVariant(v) {
      state.clinicalVariant = v || 'normal';
      syncCircStyle();
    },
    update() {},
  };
}
