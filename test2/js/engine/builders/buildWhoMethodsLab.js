import * as THREE from 'three';
import { getClinicalTextures } from '../textures.js';
import { makeClinicalPin } from '../labels.js?v=12';
import {
  createAnatomicalGlansGeometry,
  createAnatomicalShaftGeometry,
  createAnatomicalPrepuceGeometry,
  createAnatomicalFrenulumGeometry,
  createAnatomicalScrotumGeometry,
} from '../anatomyGeometry.js?v=14';

/**
 * TAB 5: WHO & NHS CLINICAL CIRCUMCISION METHODS TRAINER (ZERO OVERLAP, CLEAN STAGES)
 *  - Sculpted outward-lit Glans, Shaft & Prepuce emerging cleanly through a sterile OR fenestration drape
 *  - Excised foreskin specimen sits neatly ASIDE on the sterile surgical tray (never overlapping the glans!)
 *  - All 6 clinical methods: Forceps-Guided, Dorsal Slit, Sleeve Resection, Plastibell, Gomco/Mogen, ShangRing/ZSR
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

  // Sterile Fenestrated OR Surgical Drape resting naturally beneath an anatomically connected suprapubic body + scrotal base!
  const drape = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 1.66, 0.08, 48),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, map: tex.drape, roughness: 0.86 })
  );
  drape.scale.set(1.22, 1, 0.82);
  drape.position.set(0.08, -0.58, 0);

  // Connected Suprapubic Body Contour + Bilobed Scrotum emerging cleanly into the sterile surgical field (NO floating cut-off cylinder!)
  const bodyMount = new THREE.Mesh(
    new THREE.SphereGeometry(0.76, 36, 26),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a68a, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.01, roughness: 0.58 })
  );
  bodyMount.scale.set(0.66, 0.86, 1.12);
  bodyMount.position.set(-1.14, 0.02, 0);

  const scrotumBase = new THREE.Mesh(
    createAnatomicalScrotumGeometry({ width: 0.50, height: 0.78, depth: 0.32 }),
    new THREE.MeshPhysicalMaterial({ color: 0xcf957b, map: tex.scrotum, bumpMap: tex.scrotumBump, bumpScale: 0.02, roughness: 0.62 })
  );
  scrotumBase.rotation.y = Math.PI / 2;
  scrotumBase.rotation.z = 0.25;
  scrotumBase.position.set(-0.82, -0.36, 0);
  scrotumBase.userData.anatomyLabel = 'Bilobed Scrotum (Protected Below Sterile Field)';
  scrotumBase.userData.structKey = 'testis';

  root.add(drape, bodyMount, scrotumBase);

  // Anatomical Silicone Skills Trainer (Proximal = -X, Distal Glans = +X, Dorsal = +Y)
  const trainer = new THREE.Group();
  trainer.position.set(-0.22, 0.04, 0);
  root.add(trainer);

  // Sub-frame mapping anatomical -Y -> +X (distal) and +Z (dorsal) -> +Y (top)!
  const anatFrame = new THREE.Group();
  anatFrame.rotation.z = Math.PI / 2;
  anatFrame.rotation.x = -Math.PI / 2;
  trainer.add(anatFrame);

  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xe0ae92, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.012, roughness: 0.54, sheen: 0.34, sheenColor: new THREE.Color(0xffc7b5) });
  const glansMat = new THREE.MeshPhysicalMaterial({ color: 0xd68592, map: tex.glans, bumpMap: tex.skinBump, bumpScale: 0.004, roughness: 0.30, clearcoat: 0.30, sheen: 0.34, sheenColor: new THREE.Color(0xffb5c2) });
  const cuffMat = new THREE.MeshPhysicalMaterial({ color: 0xe09aa3, map: tex.glans, roughness: 0.38, sheen: 0.30, sheenColor: new THREE.Color(0xffc0cb) });
  const prepMat = new THREE.MeshPhysicalMaterial({ color: 0xdeac90, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.012, roughness: 0.52, sheen: 0.32, sheenColor: new THREE.Color(0xffc7b5), side: THREE.DoubleSide });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.9 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x6366f1 });
  const bellMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.12, clearcoat: 0.45, transparent: true, opacity: 0.72 });
  const sutureMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35 });
  const dpnbMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.34 });
  const stWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.3 });
  const stRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.26, clearcoat: 0.25 });

  // Sculpted Shaft anchored seamlessly into suprapubic body mount (yTop: 1.02)
  const shaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.305, botRadius: 0.258, yTop: 1.02, yBot: 0.10, capTop: false }),
    skinMat
  );
  shaft.userData.structKey = 'dorsal_nvb';
  shaft.userData.anatomyLabel = 'Proximal Penile Shaft Skin (Preserved)';

  // Continuous outer shaft skin bridge covering the 5 mm mucosal cuff while prepuce is STILL INTACT (Stages 0–2)!
  const intactBridge = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.268, botRadius: 0.282, yTop: 0.14, yBot: 0.0, capTop: false, heightSegs: 10 }),
    prepMat
  );
  intactBridge.userData.structKey = 'prepuce';
  intactBridge.userData.anatomyLabel = 'Continuous Intact Outer Prepuce Skin';

  const cuff = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.260, botRadius: 0.248, yTop: 0.12, yBot: -0.07, capTop: false, heightSegs: 14 }),
    cuffMat
  );
  cuff.userData.structKey = 'prepuce';
  cuff.userData.anatomyLabel = '5 mm Inner Mucosal Cuff (WHO/NHS Surgical Landmark)';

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
    createAnatomicalFrenulumGeometry({ glansRadius: 0.256, glansLength: 0.68, retraction: 0.92, ventralTent: 0.0, shaftRadius: 0.256 }),
    cuffMat
  );
  frenulum.userData.anatomyLabel = 'Ventral Frenulum & 6 o’clock Frenular Artery (Hemostasis Site)';
  frenulum.userData.structKey = 'prepuce';
  anatFrame.add(frenulum);

  // Clean Intact Prepuce Sleeve (generous clearance over 0.296 corona — zero pink bleed!)
  const prepuce = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({ shaftRadius: 0.282, glansMaxRadius: 0.362, glansLength: 0.68, retraction: 0.0, apertureFactor: 1.0 }),
    prepMat
  );
  prepuce.userData.structKey = 'prepuce';
  prepuce.userData.anatomyLabel = 'Intact Prepuce (Foreskin Tissue to Be Resected)';

  // Partially Retracted Prepuce (generous clearance — zero corona bleed!)
  const prepuceHalf = new THREE.Mesh(
    createAnatomicalPrepuceGeometry({ shaftRadius: 0.282, glansMaxRadius: 0.362, glansLength: 0.68, retraction: 0.56, apertureFactor: 1.0 }),
    prepMat
  );
  prepuceHalf.visible = false;
  prepuceHalf.userData.structKey = 'prepuce';

  anatFrame.add(shaft, intactBridge, cuff, glans, meatus, prepuce, prepuceHalf);

  // Excised Foreskin Specimen Dish placed cleanly ASIDE on the sterile surgical drape
  const specimenGroup = new THREE.Group();
  specimenGroup.position.set(0.55, -0.48, 0.62);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.04, 32), steelMat);
  const excisedCuff = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 16, 36), prepMat);
  excisedCuff.rotation.x = Math.PI / 2;
  excisedCuff.position.y = 0.05;
  excisedCuff.userData.anatomyLabel = 'Excised Prepuce Specimen (Sent for Histology in BXO)';
  excisedCuff.userData.structKey = 'prepuce';
  specimenGroup.add(dish, excisedCuff);
  specimenGroup.visible = false;
  root.add(specimenGroup);

  // Surgical Instruments (all in trainer coordinates: +X = distal, +Y = dorsal!)
  function makeForceps(len = 0.82) {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.020, 0.026), steelMat);
    b1.position.set(len * 0.5, 0.013, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.020, 0.026), steelMat);
    b2.position.set(len * 0.5, -0.013, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 8, 16), steelMat);
    r1.position.set(len + 0.066, 0.064, 0);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.013, 8, 16), steelMat);
    r2.position.set(len + 0.066, -0.064, 0);
    g.add(b1, b2, r1, r2);
    return g;
  }

  function makeScalpel() {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.036, 0.016), steelMat);
    handle.position.set(0.34, 0, 0);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 4), steelMat);
    blade.rotation.z = Math.PI / 2;
    blade.scale.set(0.8, 1, 0.18);
    g.add(handle, blade);
    return g;
  }

  // STAGE 0: DPNB ANESTHESIA AT 10 & 2 O'CLOCK
  const dpnbGroup = new THREE.Group();
  [-0.14, 0.14].forEach((z) => {
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), dpnbMat);
    aura.position.set(-0.68, 0.24, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.46, 8), steelMat);
    needle.position.set(-0.68, 0.52, z * 1.25);
    needle.rotation.x = -Math.sign(z) * 0.24;
    dpnbGroup.add(aura, needle);
  });
  trainer.add(dpnbGroup);

  // STAGE 3: 4-0 ABSORBABLE INTERRUPTED SUTURES AROUND 5 mm CUFF
  const sutureGroup = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.005, 6, 12), sutureMat);
    st.position.set(-0.10, Math.sin(a) * 0.262, Math.cos(a) * 0.262);
    st.rotation.y = a;
    sutureGroup.add(st);
  }
  trainer.add(sutureGroup);

  // METHOD 1: FORCEPS-GUIDED CLAMP + SCALPEL (distal to protected glans!)
  const fgGroup = new THREE.Group();
  const fgClamp = makeForceps(0.90);
  fgClamp.position.set(0.76, 0, -0.44);
  fgClamp.rotation.y = -Math.PI / 2;
  const fgScalpel = makeScalpel();
  fgScalpel.position.set(0.84, 0.34, 0.18);
  fgScalpel.rotation.z = -0.75;
  fgGroup.add(fgClamp, fgScalpel);
  trainer.add(fgGroup);

  // METHOD 2: DORSAL SLIT (10 & 2 o'clock hemostats + 12 o'clock dorsal incision line!)
  const dsGroup = new THREE.Group();
  [-0.12, 0.12].forEach((z) => {
    const h = makeForceps(0.62);
    h.position.set(0.74, 0.16, z);
    h.rotation.y = -z * 1.4;
    dsGroup.add(h);
  });
  const dsLine = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.016, 0.020), new THREE.MeshBasicMaterial({ color: 0xe11d48 }));
  dsLine.position.set(0.32, 0.345, 0);
  dsGroup.add(dsLine);
  trainer.add(dsGroup);

  // METHOD 3: SLEEVE RESECTION DUAL INK MARKINGS + SCALPEL
  const srGroup = new THREE.Group();
  [-0.12, 0.22].forEach((x) => {
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.008, 8, 40), inkMat);
    mark.rotation.y = Math.PI / 2;
    mark.position.set(x, 0, 0);
    srGroup.add(mark);
  });
  const srScalpel = makeScalpel();
  srScalpel.position.set(0.06, 0.44, 0.16);
  srScalpel.rotation.z = -1.05;
  srGroup.add(srScalpel);
  trainer.add(srGroup);

  // METHOD 4: PLASTIBELL RING + SILK LIGATURE TIE
  const pbGroup = new THREE.Group();
  const pbBell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.44, 32, 1, true), bellMat);
  pbBell.rotation.z = -Math.PI / 2;
  pbBell.position.set(0.42, 0, 0);
  const pbTie = new THREE.Mesh(new THREE.TorusGeometry(0.308, 0.015, 10, 40), sutureMat);
  pbTie.rotation.y = Math.PI / 2;
  pbTie.position.set(0.32, 0, 0);
  const pbHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.44, 12), bellMat);
  pbHandle.rotation.z = -Math.PI / 2;
  pbHandle.position.set(0.84, 0, 0);
  pbGroup.add(pbBell, pbTie, pbHandle);
  trainer.add(pbGroup);

  // METHOD 5: GOMCO / MOGEN STAINLESS PROTECTIVE CLAMP
  const gmGroup = new THREE.Group();
  const gmBell = new THREE.Mesh(new THREE.SphereGeometry(0.31, 24, 18), steelMat);
  gmBell.scale.set(1.15, 0.96, 0.96);
  gmBell.position.set(0.44, 0, 0);
  const gmPlate = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.86, 0.54), steelMat);
  gmPlate.position.set(0.76, 0.12, 0);
  const gmArm = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.055, 0.11), steelMat);
  gmArm.position.set(1.00, 0.36, 0);
  const gmNut = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.14, 16), steelMat);
  gmNut.position.set(1.14, 0.44, 0);
  gmGroup.add(gmBell, gmPlate, gmArm, gmNut);
  trainer.add(gmGroup);

  // METHOD 6: WHO SHANGRING / ZSR CIRCULAR STAPLER
  const zsrGroup = new THREE.Group();
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.278, 0.022, 12, 40), stWhite);
  innerRing.rotation.y = Math.PI / 2;
  innerRing.position.set(-0.08, 0, 0);
  const staplerShell = new THREE.Group();
  const bodyCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.68, 32), stWhite);
  bodyCyl.rotation.z = -Math.PI / 2;
  bodyCyl.position.set(0.62, 0, 0);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 24), stRed);
  knob.rotation.z = -Math.PI / 2;
  knob.position.set(1.06, 0, 0);
  [-1, 1].forEach((s) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.060, 0.065), stRed);
    h.position.set(0.84, s * 0.34, 0);
    h.rotation.z = s * 0.32;
    staplerShell.add(h);
  });
  staplerShell.add(bodyCyl, knob);
  zsrGroup.add(innerRing, staplerShell);
  trainer.add(zsrGroup);

  // Clean Textbook Pins
  const addPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    root.add(p);
    return p;
  };
  addPin('DPNB (10 & 2 o’clock — Plain Lidocaine)', [-0.36, 0.64, 0.16], [-0.90, 0.26, 0.08], '#06b6d4', 'dorsal_nvb');
  addPin('5 mm Inner Mucosal Cuff', [-0.22, 0.56, 0.18], [-0.30, 0.26, 0.08], '#be123c', 'prepuce');
  addPin('Protected Glans & Corona', [-0.12, -0.52, 0.18], [0.16, 0.02, 0.06], '#0369a1', 'glans');
  const pinSpec = addPin('Surgical Field / Specimen', [0.84, 0.50, 0.20], [0.44, 0.18, 0.10], '#d97706', 'prepuce');

  function syncScene() {
    const m = state.methodId;
    const s = state.stage; // 0, 1, 2, 3, 4

    dpnbGroup.visible = s === 0;
    fgGroup.visible = m === 'forceps_guided' && (s === 1 || s === 2);
    fgScalpel.visible = m === 'forceps_guided' && s === 2;
    dsGroup.visible = m === 'dorsal_slit' && (s === 1 || s === 2);
    srGroup.visible = m === 'sleeve_resection' && (s === 1 || s === 2);
    srScalpel.visible = m === 'sleeve_resection' && s === 2;

    pbGroup.visible = m === 'plastibell' && (s === 1 || s === 2 || s === 3);
    pbTie.visible = m === 'plastibell' && (s === 2 || s === 3);
    pbHandle.visible = m === 'plastibell' && (s === 1 || s === 2);

    gmGroup.visible = m === 'gomco_mogen' && (s === 1 || s === 2 || s === 3);

    zsrGroup.visible = m === 'shangring_stapler' && (s === 1 || s === 2 || s === 3);
    staplerShell.visible = m === 'shangring_stapler' && (s === 2 || s === 3);

    // ZERO OVERLAP: Never show intact prepuce AND excised specimen on top of glans simultaneously!
    const useHalf = s === 2 && (m === 'dorsal_slit' || m === 'sleeve_resection');
    prepuce.visible = s < 3 && !useHalf;
    intactBridge.visible = s < 3 && !useHalf;
    cuff.visible = s >= 3 || useHalf;
    prepuceHalf.visible = useHalf;
    specimenGroup.visible = s >= 3;
    sutureGroup.visible = s === 3 && (m === 'forceps_guided' || m === 'dorsal_slit' || m === 'sleeve_resection');
    if (s >= 3) {
      pinSpec.userData.anchorLocal.set(0.55, -0.44, 0.62);
    } else {
      pinSpec.userData.anchorLocal.set(0.44, 0.18, 0.10);
    }
  }

  syncScene();

  return {
    root,
    state,
    defaultCamera: { pos: [0.22, 1.18, 2.95], target: [0.06, 0.0, 0.05] },
    presets: {
      or_view: { pos: [0.22, 1.18, 2.95], target: [0.06, 0.0, 0.05] },
      distal: { pos: [2.15, 0.55, 1.45], target: [0.12, 0.0, 0] },
      top: { pos: [0.08, 2.95, 0.45], target: [0.08, 0.0, 0] },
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
