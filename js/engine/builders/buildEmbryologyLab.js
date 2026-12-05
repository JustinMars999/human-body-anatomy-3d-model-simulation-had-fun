import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

export const PREGNANCY_STAGES = [
  {
    id: 0,
    week: 1,
    trimester: 'Trimester 1 · Fertilization',
    title: 'Week 1 · Fertilization & Implantation',
    size: '0.1 mm (Microscopic Blastocyst)',
    summary: 'Sperm fertilizes the Ovum in the Fallopian Tube Ampulla → Zygote divides into Morula & Blastocyst → implants in Uterine Endometrium & secretes β-hCG!',
  },
  {
    id: 1,
    week: 8,
    trimester: 'Trimester 1 · Embryogenesis',
    title: 'Weeks 6–8 · Embryo & Heartbeat',
    size: '~1.6 cm (Raspberry size)',
    summary: 'Primitive heart beats (~150 BPM), Neural Tube closes (Folic Acid prevents Spina Bifida!), Yolk Sac nourishes early embryo & limb buds sprout!',
  },
  {
    id: 2,
    week: 12,
    trimester: 'Trimester 1 · End of 1st Tri',
    title: 'Week 12 · Placenta & Umbilical Cord',
    size: '~6 cm (Lime size · NHS Dating Scan)',
    summary: 'Placenta takes over Progesterone production; 3-vessel Umbilical Cord ("AVA": 2 Arteries + 1 Vein) connects fetus to maternal circulation!',
  },
  {
    id: 3,
    week: 20,
    trimester: 'Trimester 2 · Mid-Pregnancy',
    title: 'Week 20 · NHS Anomaly Scan',
    size: '~25 cm (Banana size)',
    summary: 'All major organs visible on 20-week ultrasound; mother feels fetal movements ("quickening"); protective Amniotic Fluid cushions the growing fetus.',
  },
  {
    id: 4,
    week: 30,
    trimester: 'Trimester 3 · Lung Maturation',
    title: 'Week 30 · Brain & Lung Surfactant',
    size: '~40 cm · ~1.4 kg',
    summary: 'Rapid cerebral cortex folding & subcutaneous fat deposition; Type II pneumocytes begin making DPPC Surfactant so alveoli stay open at birth!',
  },
  {
    id: 5,
    week: 40,
    trimester: 'Trimester 3 · Full-Term Birth',
    title: 'Week 40 · Cephalic Engagement & Birth',
    size: '~50 cm · ~3.4 kg (Full Term!)',
    summary: 'Fetus turns head-down (Cephalic Vertex) engaging the Female Bony Pelvis; Oxytocin contractions dilate the Cervix to 10 cm for delivery!',
  },
];

/**
 * Clinical 3D Embryology & Fetal Development Simulator (Fertilization Week 1 -> Full-Term Birth Week 40!)
 * Combines:
 *  - Stage 1 (Week 1): Interactive microscopic Fertilization (Ovum / Zona Pellucida + Motile Sperm + Blastocyst!)
 *  - Stages 2–6 (Weeks 6–40): Translucent expanding Uterus, Amniotic Sac, Placenta, 3-Vessel Umbilical Cord ("AVA"),
 *    animated beating Fetal Heart, smooth gestational growth & head-down Cephalic rotation into the REAL NIH CT Female Pelvis!
 */
export function buildEmbryologyLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'EmbryologyLabRoot';

  const state = {
    week: 1, // 1..40
    playing: true,
    pelvisLoaded: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // VIEW A (WEEK 1–3): MICROSCOPIC FERTILIZATION (OVUM + MOTILE SPERM + BLASTOCYST!)
  // =========================================================================
  const fertGroup = new THREE.Group();
  root.add(fertGroup);

  // Translucent Zona Pellucida & Corona Radiata surrounding the Golden Oocyte (Ovum)
  const zonaMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef08a,
    roughness: 0.22,
    clearcoat: 0.3,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const ovumMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
    roughness: 0.32,
    clearcoat: 0.2,
  });
  const pronucleusMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.3 });

  const zonaSphere = new THREE.Mesh(new THREE.SphereGeometry(0.76, 32, 24), zonaMat);
  zonaSphere.userData.anatomyLabel = 'Zona Pellucida (Glycoprotein Coat — Cortical Reaction Blocks Polyspermy!)';
  const ovumCore = new THREE.Mesh(new THREE.SphereGeometry(0.56, 32, 24), ovumMat);
  ovumCore.userData.anatomyLabel = 'Mature Oocyte / Ovum (23 Chromosomes — Arrested in Metaphase II!)';
  const femalePronuc = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), pronucleusMat);
  femalePronuc.position.set(-0.08, 0.04, 0.14);
  femalePronuc.userData.anatomyLabel = 'Female Pronucleus (23 Maternal Chromosomes)';
  fertGroup.add(zonaSphere, ovumCore, femalePronuc);

  // Corona Radiata granulosa cells orbiting the Zona Pellucida
  const coronaMat = new THREE.MeshPhysicalMaterial({ color: 0xfde68a, roughness: 0.4, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 18; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const cell = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), coronaMat);
    cell.position.set(Math.sin(phi) * Math.cos(theta) * 0.82, Math.cos(phi) * 0.82, Math.sin(phi) * Math.sin(theta) * 0.82);
    cell.userData.anatomyLabel = 'Corona Radiata (Follicular Granulosa Cells)';
    fertGroup.add(cell);
  }

  // Animated Motile Spermatozoa swimming toward the Ovum (Acrosome head + Midpiece + undulating Flagellum!)
  const spermMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.3, roughness: 0.25 });
  const spermList = [];
  const spermAngles = [
    [-1.65, 0.35, 0.25],
    [-1.55, -0.45, 0.30],
    [-1.45, 0.05, 0.45],
    [1.55, 0.55, -0.15],
    [1.48, -0.35, 0.35],
    [-1.25, 0.85, -0.20],
    [-1.35, -0.82, -0.15],
  ];
  spermAngles.forEach(([sx, sy, sz], idx) => {
    const sp = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), spermMat);
    head.scale.set(1.45, 0.78, 0.68);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.004, 0.42, 8), spermMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.26;
    sp.add(head, tail);
    sp.userData.anatomyLabel = 'Spermatozoon (23 Paternal Chromosomes + Acrosome Enzymes)';
    fertGroup.add(sp);
    const startPos = new THREE.Vector3(sx, sy, sz);
    const dir = startPos.clone().negate().normalize();
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    spermList.push({ group: sp, tail, startPos, dir, phase: idx / spermAngles.length, isWinner: idx === 2 });
  });

  addPin(fertGroup, 'Mature Ovum / Oocyte (23 Maternal)', [0.0, 0.96, 0.14], '#d97706', 'Released from Ovary at ovulation; fertilized inside the Ampulla of the Fallopian Tube within 12–24 hours!');
  addPin(fertGroup, 'Zona Pellucida (Blocks Polyspermy)', [0.88, 0.46, 0.14], '#eab308', 'Once the first sperm penetrates, Ca²⁺ waves trigger the Cortical Reaction hardening the Zona Pellucida so no 2nd sperm enters!');
  addPin(fertGroup, 'Spermatozoa (Acrosome Reaction · 23 Paternal)', [-1.22, -0.34, 0.24], '#0284c7', 'Capacitated sperm release acrosomal enzymes (hyaluronidase/acrosin) to reach the oocyte membrane → forms 46-chromosome Diploid Zygote!');
  addPin(fertGroup, 'Next: Morula → Blastocyst → β-hCG Implantation', [0.86, -0.68, 0.14], '#7c3aed', 'By Day 6–7 the Blastocyst implants in the Uterine Endometrium and syncytiotrophoblasts secrete β-hCG (positive pregnancy test!).');

  // =========================================================================
  // VIEW B (WEEKS 4–40): GROWING EMBRYO -> FULL-TERM FETUS INSIDE UTERUS & REAL NIH PELVIS!
  // =========================================================================
  const gestationGroup = new THREE.Group();
  gestationGroup.visible = false;
  root.add(gestationGroup);

  // Translucent REAL NIH CT Female Bony Pelvis framing the lower uterine segment & birth canal!
  const pelvisHolder = new THREE.Group();
  pelvisHolder.position.set(0, -1.04, -0.05);
  gestationGroup.add(pelvisHolder);

  let pelvisStarted = false;
  const ensurePelvisLoaded = () => {
    if (pelvisStarted) return;
    pelvisStarted = true;
    loadNihAlignedOrgan({
      url: NIH_ORGANS.pelvis.urlFemale,
      tr: null,
      dim: NIH_ORGANS.pelvis.dimFemale,
      name: 'Female Bony Pelvis — Gynecoid Birth Canal (NIH CT)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe7dec8,
          roughness: 0.5,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        }),
    })
      .then((model) => {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        const sc = 1.95 / Math.max(sz.x, 0.001);
        model.scale.multiplyScalar(sc);
        model.updateMatrixWorld(true);
        const pb = new THREE.Box3().setFromObject(model);
        const pc = new THREE.Vector3();
        pb.getCenter(pc);
        model.position.sub(pc);
        pelvisHolder.add(model);
        state.pelvisLoaded = true;
      })
      .catch(() => {});
  };

  // Translucent Expanding Muscular Uterus (Myometrium) + Amniotic Sac + Lower Cervix!
  const uterusMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc6872,
    roughness: 0.38,
    clearcoat: 0.14,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const amnionMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.16,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const placentaMat = new THREE.MeshPhysicalMaterial({
    color: 0x9f1239,
    roughness: 0.52,
    clearcoat: 0.12,
  });
  const fetusSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0bda3,
    roughness: 0.42,
    clearcoat: 0.12,
  });

  const wombGroup = new THREE.Group();
  wombGroup.position.set(0, 0.08, 0);
  gestationGroup.add(wombGroup);

  const uterusShell = new THREE.Mesh(new THREE.SphereGeometry(0.96, 32, 24), uterusMat);
  uterusShell.scale.set(0.92, 1.16, 0.84);
  uterusShell.userData.anatomyLabel = 'Gravid Uterus (Myometrium Expands ~500× During Pregnancy!)';

  const amnioticSac = new THREE.Mesh(new THREE.SphereGeometry(0.86, 28, 22), amnionMat);
  amnioticSac.scale.set(0.90, 1.12, 0.82);
  amnioticSac.userData.anatomyLabel = 'Amniotic Sac & Fluid (Cushions Fetus & Aids Lung Development!)';

  // Cervical Canal Ring at inferior pole (Visibly dilates to 10 cm at Week 40!)
  const cervixRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.055, 12, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xd97380, roughness: 0.4, transparent: true, opacity: 0.72 })
  );
  cervixRing.rotation.x = Math.PI / 2;
  cervixRing.position.set(0, -1.08, 0);
  cervixRing.userData.anatomyLabel = 'Cervix (Dilates 0 → 10 cm During Labor via Oxytocin!)';

  // Disc-shaped Vascular Placenta implanted flush on the upper-left inner uterine wall!
  const placenta = new THREE.Mesh(new THREE.SphereGeometry(0.40, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.46), placentaMat);
  placenta.scale.set(1.08, 0.52, 1.0);
  placenta.position.set(-0.46, 0.58, -0.02);
  placenta.rotation.z = 0.78;
  placenta.userData.anatomyLabel = 'Placenta (Maternal-Fetal O₂, Nutrient & IgG Antibody Exchange — Zero Blood Mixing!)';

  // Early Embryonic Yolk Sac (Visible Weeks 4–10, regresses once Placenta takes over at Week 12!)
  const yolkSac = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, transparent: true, opacity: 0.82 })
  );
  yolkSac.position.set(0.32, -0.18, 0.14);
  yolkSac.userData.anatomyLabel = 'Yolk Sac (First Site of Embryonic Blood Cell Production before Liver/Marrow!)';

  wombGroup.add(uterusShell, amnioticSac, cervixRing, placenta, yolkSac);

  // --- SCULPTED ANATOMICAL 3D FETUS (Curled Fetal Posture, Head, Torso, Limbs & Beating Fetal Heart!) ---
  const fetusPivot = new THREE.Group();
  fetusPivot.position.set(0.06, 0.02, 0.02);
  wombGroup.add(fetusPivot);

  // Smooth C-curved Fetal Spine & Torso
  const torsoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.34, 0.0),   // Neck/upper thorax
    new THREE.Vector3(-0.14, 0.14, -0.04), // Upper back
    new THREE.Vector3(-0.16, -0.12, -0.02), // Lumbar curve
    new THREE.Vector3(-0.02, -0.32, 0.04), // Buttocks/pelvis
  ]);
  const fetalTorso = new THREE.Mesh(new THREE.TubeGeometry(torsoCurve, 24, 0.175, 18, false), fetusSkinMat);
  const fetalPelvisCap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), fetusSkinMat);
  fetalPelvisCap.position.set(-0.02, -0.32, 0.04);
  fetalTorso.userData.anatomyLabel = 'Developing Fetus (Curled Fetal Attitude)';

  // Proportional Fetal Head (larger head-to-body ratio in early trimesters!)
  const fetalHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 26, 20), fetusSkinMat);
  fetalHead.scale.set(0.96, 1.08, 0.94);
  fetalHead.position.set(0.08, 0.56, 0.06);
  fetalHead.userData.anatomyLabel = 'Fetal Cranium (Fontanelles Allow Molding Through Birth Canal!)';

  // Subtle sculpted chin/nose profile & closed fetal eyelids
  const fetalFace = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), fetusSkinMat);
  fetalFace.position.set(0.22, 0.51, 0.10);
  const eyeDotMat = new THREE.MeshStandardMaterial({ color: 0x7c4a3a, roughness: 0.6 });
  [-0.08, 0.08].forEach((ez) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeDotMat);
    e.position.set(0.26, 0.56, 0.08 + ez);
    fetusPivot.add(e);
  });

  // Glowing Beating Fetal Heart (~140–160 BPM visible softly in anterior thorax!)
  const fetalHeart = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.65, roughness: 0.3 })
  );
  fetalHeart.position.set(0.04, 0.18, 0.12);
  fetalHeart.userData.anatomyLabel = 'Fetal Heart (~140–160 BPM — Beats by Week 6! Foramen Ovale & Ductus Arteriosus Shunts)';

  // Curled Upper & Lower Limbs (scale smoothly from tiny limb buds at Week 6 -> full limbs by Week 20–40!)
  const limbsGroup = new THREE.Group();
  [-1, 1].forEach((s) => {
    const zOff = s * 0.15;
    // Flexed Arm
    const armC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.24, zOff),
      new THREE.Vector3(0.14, 0.14, zOff * 1.05),
      new THREE.Vector3(0.20, 0.28, zOff * 0.72),
    ]);
    const armM = new THREE.Mesh(new THREE.TubeGeometry(armC, 16, 0.052, 10, false), fetusSkinMat);
    const handM = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), fetusSkinMat);
    handM.position.set(0.20, 0.29, zOff * 0.70);

    // Flexed Leg tucked against abdomen
    const legC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, -0.30, zOff * 0.85),
      new THREE.Vector3(0.24, -0.18, zOff * 1.15),
      new THREE.Vector3(0.12, -0.44, zOff * 0.75),
    ]);
    const legM = new THREE.Mesh(new THREE.TubeGeometry(legC, 18, 0.064, 10, false), fetusSkinMat);
    const footM = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), fetusSkinMat);
    footM.scale.set(1.3, 0.75, 0.8);
    footM.position.set(0.13, -0.46, zOff * 0.72);

    limbsGroup.add(armM, handM, legM, footM);
  });

  fetusPivot.add(fetalTorso, fetalPelvisCap, fetalHead, fetalFace, fetalHeart, limbsGroup);

  // Coiled 3-Vessel Umbilical Cord ("AVA": 1 Oxygenated Red Vein + 2 Deoxygenated Blue Arteries in Wharton's Jelly!)
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.48, 0.56, 0.0),
    new THREE.Vector3(-0.28, 0.24, 0.22),
    new THREE.Vector3(0.18, -0.02, 0.26),
    new THREE.Vector3(0.08, -0.08, 0.12),
  ]);
  const cordJelly = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 32, 0.044, 12, false),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.24, transparent: true, opacity: 0.45, depthWrite: false })
  );
  const cordVein = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 32, 0.018, 8, false), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 }));
  cordJelly.userData.anatomyLabel = 'Umbilical Cord ("AVA": 2 Arteries + 1 Oxygenated Vein in Wharton\'s Jelly!)';
  wombGroup.add(cordJelly, cordVein);

  // Animated Oxygen/Nutrient Pulses flowing from Placenta -> Umbilical Vein -> Fetus!
  const cordPulses = [];
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  for (let i = 0; i < 6; i++) {
    const pm = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), pulseMat);
    wombGroup.add(pm);
    cordPulses.push({ mesh: pm, phase: i / 6 });
  }

  addPin(gestationGroup, 'Placenta (O₂, Nutrients & Maternal IgG)', [-0.88, 0.88, 0.14], '#9f1239', 'Disc-shaped exchange organ delivering maternal O₂, glucose & IgG antibodies while removing fetal CO₂ — maternal & fetal blood NEVER mix!');
  addPin(gestationGroup, 'Umbilical Cord ("AVA": 2 Arteries · 1 Vein)', [0.68, 0.52, 0.20], '#e11d48', 'Exam Trap: Umbilical VEIN carries OXYGENATED blood TO the baby; 2 Umbilical ARTERIES return deoxygenated blood to the Placenta!');
  addPin(gestationGroup, 'Beating Fetal Heart (~150 BPM)', [0.66, 0.08, 0.22], '#dc2626', 'Starts beating at Week 5–6! Bypasses non-breathing fetal lungs via Foramen Ovale & Ductus Arteriosus (which close at first breath!).');
  addPin(gestationGroup, 'Amniotic Sac & Expanding Uterus', [-0.94, 0.02, 0.16], '#0284c7', 'Sterile amniotic fluid maintains temperature, prevents cord compression & lets the fetus practice breathing/swallowing!');
  addPin(gestationGroup, 'Cervix (Dilates to 10 cm) & Female Pelvis', [0.64, -1.04, 0.18], '#9333ea', 'At Week 38–40 baby turns head-down (Cephalic Vertex) into the real CT Female Pelvis; Oxytocin dilates the Cervix to 10 cm for birth!');

  const getStageForWeek = (wk) => {
    if (wk <= 3) return PREGNANCY_STAGES[0];
    if (wk <= 9) return PREGNANCY_STAGES[1];
    if (wk <= 16) return PREGNANCY_STAGES[2];
    if (wk <= 25) return PREGNANCY_STAGES[3];
    if (wk <= 35) return PREGNANCY_STAGES[4];
    return PREGNANCY_STAGES[5];
  };

  const applyWeekMorph = (wk) => {
    const isFert = wk <= 3;
    fertGroup.visible = isFert;
    gestationGroup.visible = !isFert;
    if (isFert) return;

    // Normalized gestational growth 0 (Week 4) -> 1 (Week 40)
    const t = THREE.MathUtils.clamp((wk - 4) / 36, 0, 1);

    // Uterus expands dramatically from small pelvic pear (0.48) -> full-term gravid uterus (1.12)
    const wombSc = 0.54 + t * 0.58;
    wombGroup.scale.setScalar(wombSc);
    wombGroup.position.y = -0.45 + t * 0.62;

    // Fetus grows from tiny Week 6 embryo (0.36) -> full-term Week 40 baby (1.12)
    const fSc = 0.36 + t * 0.76;
    fetusPivot.scale.setScalar(fSc);

    // Limbs sprout visibly from tiny buds at Week 6 -> full limbs by Week 14+
    const limbGrow = THREE.MathUtils.clamp((wk - 5) / 10, 0.18, 1.0);
    limbsGroup.scale.setScalar(limbGrow);

    // Yolk sac present early (Weeks 4–11), then regresses as Placenta takes over!
    yolkSac.visible = wk < 12;
    placenta.scale.set(0.65 + t * 0.52, 0.35 + t * 0.25, 0.65 + t * 0.45);

    // Classic Cephalic Version: Around Weeks 32–36, baby naturally rotates HEAD-DOWN (180° flip) toward the birth canal!
    const flipT = THREE.MathUtils.smoothstep(wk, 31, 37);
    fetusPivot.rotation.z = flipT * Math.PI;
    fetusPivot.position.y = 0.04 - flipT * 0.16; // engages head down into pelvis at full term!

    // Cervix dilates dramatically at Weeks 38–40 (0 cm -> 10 cm labor dilation!)
    const dilate = 1.0 + THREE.MathUtils.smoothstep(wk, 37, 40) * 1.45;
    cervixRing.scale.set(dilate, dilate, 1.0);
  };

  applyWeekMorph(state.week);

  const setParams = (params) => {
    if (typeof params.week === 'number') {
      state.week = THREE.MathUtils.clamp(params.week, 1, 40);
      applyWeekMorph(state.week);
    }
    if (typeof params.playing === 'boolean') state.playing = params.playing;
  };

  const update = (time, dt) => {
    if (gestationGroup.visible && !pelvisStarted) ensurePelvisLoaded();

    if (state.playing) {
      // Smooth continuous timeline (~22s full 1->40 week showcase)
      state.week += dt * 1.85;
      if (state.week > 40.5) state.week = 1.0;
      applyWeekMorph(state.week);
    }

    if (fertGroup.visible) {
      ovumCore.rotation.y = time * 0.25;
      zonaSphere.rotation.y = -time * 0.18;
      spermList.forEach((s) => {
        s.phase = (s.phase + dt * 0.28) % 1.0;
        const reach = s.isWinner ? 0.64 : 0.48;
        s.group.position.copy(s.startPos).lerp(new THREE.Vector3(0, 0, 0), s.phase * reach);
        s.tail.rotation.y = Math.sin(time * 24 + s.phase * 10) * 0.32;
      });
    }

    if (gestationGroup.visible) {
      // Fetal heart beating visibly at ~150 BPM (2.5 Hz!)
      const hb = 1.0 + Math.pow(Math.max(0, Math.sin(time * Math.PI * 2.5)), 4) * 0.28;
      fetalHeart.scale.setScalar(hb);

      // Gentle fetal breathing/floating motion inside amniotic fluid
      fetusPivot.position.x = 0.04 + Math.sin(time * 1.2) * 0.025;

      // Oxygenated blood pulses traveling from Placenta -> Fetus along Umbilical Cord
      cordPulses.forEach((p) => {
        p.phase = (p.phase + dt * 0.45) % 1.0;
        cordCurve.getPointAt(p.phase, p.mesh.position);
      });
    }
  };

  const getTelemetry = () => {
    const wk = Math.min(40, Math.max(1, Math.round(state.week)));
    const st = getStageForWeek(wk);
    return {
      week: wk,
      stageTitle: st.title,
      trimester: st.trimester,
      size: st.size,
      playing: state.playing,
    };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.16, 0.12, 5.35], target: [0.02, -0.04, 0] },
  };
}
