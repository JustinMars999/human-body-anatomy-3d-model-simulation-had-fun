import * as THREE from 'three';
import { CIRCUMCISION_STYLES } from '../../data/clinicalData.js?v=10';
import { getClinicalTextures } from '../textures.js?v=10';
import { makeClinicalPin } from '../labels.js?v=2';
import {
  createAnatomicalGlansGeometry,
  createAnatomicalShaftGeometry,
  createAnatomicalPrepuceGeometry,
  createAnatomicalFrenulumGeometry,
  createAnatomicalScrotumGeometry,
} from '../anatomyGeometry.js?v=10';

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
    ventralTent: 0.85, // 0..1 lift of ventral foreskin in Ventral Frenulum Exam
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
    color: 0xe2929c,
    map: tex.glans,
    roughness: 0.30,
    clearcoat: 0.28,
    sheen: 0.38,
    sheenColor: new THREE.Color(0xffc2ce),
  });
  const meatusInnerMat = new THREE.MeshStandardMaterial({ color: 0x6d1f2f, roughness: 0.5 });

  // =========================================================================
  // VIEW A: SIDE-BY-SIDE UNCIRCUMCISED vs. CIRCUMCISED
  // =========================================================================
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.22 });
  const rimIntact = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 });
  const rimCirc = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 });

  function makePedestal(x, rimMat) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.055, 48), baseMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.016, 10, 48), rimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    g.add(disc, ring);
    g.position.set(x, -1.16, 0);
    return g;
  }
  sideBySideGroup.add(makePedestal(-1.02, rimIntact), makePedestal(1.02, rimCirc));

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

    const scrotum = new THREE.Mesh(createAnatomicalScrotumGeometry({ width: 0.58, height: 0.94, depth: 0.28 }), scrotumMat);
    scrotum.position.set(0, -0.40, -0.26);
    tagTree(scrotum, 'Bilobed Scrotum (Right & Left Testicles · Median Raphe)', 'testis');
    unit.add(scrotum);

    const rootBlend = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), skinMat);
    rootBlend.scale.set(1.06, 0.85, 0.95);
    rootBlend.position.set(0, 0.22, -0.02);
    unit.add(rootBlend);

    const penileAxis = new THREE.Group();
    penileAxis.position.set(0, 0.12, 0.26);
    penileAxis.rotation.x = 0.06;
    unit.add(penileAxis);

    const shaftMesh = new THREE.Mesh(
      createAnatomicalShaftGeometry({ topRadius: 0.275, botRadius: 0.242, yTop: 0.28, yBot: -0.32, capTop: true }),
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

    // Sculpted Triangular Elastic Ventral Frenulum Web!
    const frenulum = new THREE.Mesh(
      createAnatomicalFrenulumGeometry({ glansRadius: 0.242, glansLength: 0.62, tentAmount: 0.08 }),
      frenMat
    );
    frenulum.position.set(0, -0.32, 0);
    tagTree(frenulum, 'Ventral Frenulum (Elastic Triangular Mucosal Web & Frenular Artery)', 'prepuce');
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

  const addSidePin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    sideBySideGroup.add(p);
    return p;
  };

  addSidePin('UNCIRCUMCISED (Intact)', [-0.98, 0.86, 0.14], [-1.02, 0.36, 0.24], '#0f766e', 'prepuce');
  addSidePin('Intact Prepuce', [-1.34, -0.44, 0.34], [-1.02, -0.44, 0.56], '#0f766e', 'prepuce');
  addSidePin('Bilobed Scrotum (2 Testes)', [-1.26, -0.94, -0.02], [-1.22, -0.58, -0.02], '#b45309', 'testis');

  addSidePin('CIRCUMCISED (Exposed)', [0.98, 0.86, 0.14], [1.02, 0.36, 0.24], '#0369a1', 'glans');
  const pinScar = addSidePin('Scar Line (High/Low)', [1.38, 0.16, 0.34], [1.02, -0.04, 0.52], '#be123c', 'prepuce');
  const pinInnerCuff = addSidePin('Inner Foreskin', [1.40, -0.16, 0.36], [1.02, -0.16, 0.52], '#d97706', 'prepuce');
  addSidePin('Corona & Sulcus', [1.40, -0.48, 0.38], [1.02, -0.24, 0.56], '#0369a1', 'glans');
  addSidePin('Glans & Meatus', [1.36, -0.84, 0.38], [1.02, -0.68, 0.38], '#0284c7', 'urethra');

  // =========================================================================
  // VIEW B: DEDICATED VENTRAL PENIS, FORESKIN & FRENULUM CLINICAL EXAM
  // (Directly matches the user's ventral clinical reference photo!)
  // =========================================================================
  const examStage = new THREE.Group();
  examStage.position.set(0, -0.08, 0);
  frenulumExamGroup.add(examStage);

  // Subtle anatomical lower-abdominal / inguinal clinical exam base
  const examBed = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.56, 0.16, 48),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.15 })
  );
  examBed.scale.set(1.15, 1, 0.92);
  examBed.position.set(0, -0.78, -0.18);
  examStage.add(examBed);

  // Bilobed Scrotum positioned superiorly/proximally (matching supine patient ventral examination view!)
  const examScrotum = new THREE.Mesh(createAnatomicalScrotumGeometry({ width: 0.64, height: 0.88, depth: 0.38 }), scrotumMat);
  examScrotum.position.set(0, 0.72, -0.22);
  examScrotum.rotation.x = 0.35;
  tagTree(examScrotum, 'Scrotum (Bilobed · Paired Testes & Median Raphe)', 'testis');
  examStage.add(examScrotum);

  // Ventral Bulbospongiosus / Corpus Spongiosum proximal contour bridging scrotum to ventral shaft!
  const examBulbo = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 28, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a185, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.012, roughness: 0.58 })
  );
  examBulbo.scale.set(0.95, 1.15, 0.82);
  examBulbo.position.set(0, 0.44, 0.02);
  tagTree(examBulbo, 'Bulbospongiosus Muscle Region & Corpus Spongiosum', 'perineal_muscles');
  examStage.add(examBulbo);

  // Ventral-Facing Penis Specimen (rotate Y by Math.PI so Ventral -Z faces STRAIGHT TOWARD THE FRONT CAMERA +Z!)
  const examPenis = new THREE.Group();
  examPenis.position.set(0, 0.04, 0.14);
  examPenis.rotation.y = Math.PI; // Ventral (-Z) now faces +Z (front camera)!
  examPenis.rotation.x = -0.48; // Tilted smoothly upward-forward toward viewer for clear ventral & meatal inspection!
  examStage.add(examPenis);

  const examShaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.31, botRadius: 0.275, yTop: 0.58, yBot: -0.22, capTop: true }),
    skinMat
  );
  tagTree(examShaft, 'Ventral Penile Shaft, Median Raphe & Corpus Spongiosum', 'corpus_spongiosum');
  examPenis.add(examShaft);

  const examGlans = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.275, coronaRadius: 0.332, length: 0.72 }),
    moistGlansMat
  );
  examGlans.position.set(0, -0.22, 0);
  tagTree(examGlans, 'Glans of Penis (Ventral Lobes & Frenular Groove)', 'glans');
  examPenis.add(examGlans);

  const examMeatus = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.088, 0.016), meatusInnerMat);
  examMeatus.position.set(0, -0.885, -0.068);
  examMeatus.rotation.x = 0.35;
  tagTree(examMeatus, 'External Urethral Opening (Meatus)', 'urethra');
  examPenis.add(examMeatus);

  // Dynamic Ventral Tenting Foreskin (Outer Skin + Inner Pink Mucosa) + Dynamic Stretched Triangular Frenulum Web!
  const examPrepuceHolder = new THREE.Group();
  examPrepuceHolder.position.set(0, -0.22, 0);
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

  addExamPin('Scrotum (Bilobed)', [-0.88, 0.78, 0.14], [-0.26, 0.72, 0.04], '#b45309', 'testis');
  addExamPin('Bulbospongiosus Region', [0.88, 0.62, 0.18], [0.06, 0.40, 0.22], '#b91c1c', 'perineal_muscles');
  addExamPin('Foreskin (Outer & Inner)', [-0.94, 0.12, 0.42], [-0.14, -0.08, 0.62], '#0f766e', 'prepuce');
  addExamPin('Frenulum & Frenular Artery', [0.94, -0.04, 0.46], [0.02, -0.24, 0.56], '#be123c', 'prepuce');
  addExamPin('Glans of Penis (Ventral)', [-0.92, -0.56, 0.44], [-0.16, -0.44, 0.52], '#0369a1', 'glans');
  addExamPin('External Urethral Opening', [0.92, -0.66, 0.46], [0.0, -0.66, 0.54], '#0284c7', 'urethra');

  function syncVentralExam() {
    if (examOuterPrepuce) { examPrepuceHolder.remove(examOuterPrepuce); examOuterPrepuce.geometry.dispose(); }
    if (examInnerMucosa) { examPrepuceHolder.remove(examInnerMucosa); examInnerMucosa.geometry.dispose(); }
    if (examFrenulum) { examPrepuceHolder.remove(examFrenulum); examFrenulum.geometry.dispose(); }
    if (examFrenArtery) { examPrepuceHolder.remove(examFrenArtery); examFrenArtery.geometry.dispose(); }

    const tent = state.ventralTent;
    // Outer cutaneous foreskin gently retracted & tented ventrally to reveal inner mucosa + frenulum web!
    examOuterPrepuce = new THREE.Mesh(
      createAnatomicalPrepuceGeometry({
        shaftRadius: 0.288,
        glansMaxRadius: 0.378,
        glansLength: 0.72,
        retraction: 0.62,
        apertureFactor: 1.0,
        ventralTent: tent,
      }),
      prepuceMat
    );
    tagTree(examOuterPrepuce, 'Foreskin — Outer Cutaneous Lamina', 'prepuce');

    // Glistening pink Inner Preputial Mucosal Liner sitting cleanly inside the tented rim!
    examInnerMucosa = new THREE.Mesh(
      createAnatomicalPrepuceGeometry({
        shaftRadius: 0.280,
        glansMaxRadius: 0.368,
        glansLength: 0.70,
        retraction: 0.64,
        apertureFactor: 1.0,
        ventralTent: tent * 0.96,
      }),
      innerMucosaMat
    );
    tagTree(examInnerMucosa, 'Foreskin — Inner Pink Mucosal Lamina & Ridged Band', 'prepuce');

    // Sculpted Triangular Elastic Frenulum Web stretching straight from below Meatus to tented Foreskin rim!
    examFrenulum = new THREE.Mesh(
      createAnatomicalFrenulumGeometry({ glansRadius: 0.275, glansLength: 0.72, tentAmount: tent }),
      frenMat
    );
    tagTree(examFrenulum, 'Frenulum of Prepuce (Elastic Triangular Mucosal Web)', 'prepuce');

    // Fine Frenular Artery tracing the free concave edge of the Frenulum (critical surgical landmark!)
    const zStart = -0.275 * 0.44;
    const zEnd = -0.275 * (1.0 + tent * 0.82);
    const yStart = -0.72 * 0.76;
    const yEnd = -0.72 * (0.28 + tent * 0.26);
    examFrenArtery = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, yStart, zStart),
          new THREE.Vector3(0, (yStart + yEnd) * 0.48, (zStart + zEnd) * 0.52),
          new THREE.Vector3(0, yEnd, zEnd),
        ]),
        16,
        0.008,
        8,
        false
      ),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 })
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
    const geo = createAnatomicalPrepuceGeometry({
      shaftRadius: 0.272,
      glansMaxRadius: 0.354,
      glansLength: 0.62,
      retraction: state.retraction,
      apertureFactor: 1.0,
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
    const tFrac = THREE.MathUtils.clamp((0.28 - ySplit) / 0.60, 0, 1);
    const rSplit = THREE.MathUtils.lerp(0.275, 0.242, Math.pow(tFrac, 0.85));

    circ.shaftMesh.geometry.dispose();
    circ.shaftMesh.geometry = createAnatomicalShaftGeometry({
      topRadius: 0.275,
      botRadius: rSplit,
      yTop: 0.28,
      yBot: ySplit,
      capTop: true,
      looseFolds: looseAmt,
    });

    if (mucosalCuffMesh) {
      cuffHolder.remove(mucosalCuffMesh);
      mucosalCuffMesh.geometry.dispose();
      mucosalCuffMesh = null;
    }
    const cuffGeo = createAnatomicalShaftGeometry({
      topRadius: rSplit,
      botRadius: 0.244,
      yTop: ySplit,
      yBot: -0.33,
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
    scarLine.scale.set(1.02 * scarR, 0.95 * scarR, isProminent ? 2.6 : 1.15);
    scarMat.color.setHex(isProminent ? 0x8f3f4a : 0xb26d74);

    // Rebuild carved glans for Meatal Stenosis (pinhole narrowed meatus!) vs Normal slit
    const isStenosis = state.clinicalVariant === 'meatal_stenosis';
    circ.glans.geometry.dispose();
    circ.glans.geometry = createAnatomicalGlansGeometry({
      baseRadius: 0.242,
      coronaRadius: 0.296,
      length: 0.62,
      meatalStenosis: isStenosis,
    });
    circ.meatusShadow.scale.set(isStenosis ? 0.45 : 1.0, isStenosis ? 0.36 : 1.0, 1.0);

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
    defaultCamera: { pos: [0, 0.04, 5.45], target: [0, -0.14, 0] },
    presets: {
      anterior: { pos: [0, 0.04, 5.45], target: [0, -0.14, 0] },
      ventral: { pos: [0, -0.88, -3.95], target: [0, -0.28, 0] },
      intact_zoom: { pos: [-1.02, -0.20, 2.35], target: [-1.02, -0.32, 0.16] },
      circ_zoom: { pos: [1.02, -0.20, 2.35], target: [1.02, -0.32, 0.16] },
      frenulum_close: { pos: [0.18, -0.02, 4.15], target: [0, -0.02, 0.14] },
    },
    setViewMode(m) {
      state.viewMode = m === 'frenulum_exam' ? 'frenulum_exam' : 'side_by_side';
      syncViewMode();
    },
    setVentralTent(val) {
      state.ventralTent = THREE.MathUtils.clamp(Number(val) || 0, 0, 1);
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
