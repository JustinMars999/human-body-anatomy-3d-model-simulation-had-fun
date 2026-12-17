import * as THREE from 'three';
import { PHIMOSIS_GRADES } from '../../data/clinicalData.js?v=22';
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
 * TAB 4: DOCTOR-GRADE INTERACTIVE 3D PHIMOSIS (KIKIROS 0–5), BXO (LICHEN SCLEROSUS) & PARAPHIMOSIS (v22 — 360° ZERO-CLIPPING)
 *  - Watertight shaft-to-glans & shaft-to-body/scrotum anatomical continuity from every 360° angle
 *  - Corrugated retracted skin folds on Kikiros 0–1 (with subtle proximal tight waist on Kikiros 1)
 *  - Zero glans bleed-through across Kikiros 2–5 & BXO/LS
 *  - Pearly-white porcelain BXO fibrotic collar with subtle radial fissuring lines
 *  - Sculpted organically lobulated boggy Paraphimosis edema collar distal to the constricting tourniquet ring
 */
export function buildPhimosisLab({ onSelect }) {
  const root = new THREE.Group();
  root.name = 'PhimosisLabRoot';
  const tex = getClinicalTextures();

  const state = {
    gradeId: 'k3',
  };

  // Smooth contoured anatomical pubic-body & bilobed scrotal base (connects shaft seamlessly to the body!)
  const bodySkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xdba78b,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.011,
    roughness: 0.58,
  });

  const bodyMount = new THREE.Mesh(new THREE.SphereGeometry(0.84, 36, 28), bodySkinMat);
  bodyMount.scale.set(0.68, 0.92, 1.16);
  bodyMount.position.set(-1.14, -0.02, 0);
  root.add(bodyMount);

  // Organic root transition cuff blending shaft root cleanly into suprapubic mount & scrotum (zero step seam!)
  const rootCollar = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 20), bodySkinMat);
  rootCollar.scale.set(0.82, 0.98, 0.96);
  rootCollar.position.set(-0.76, 0.02, 0);
  root.add(rootCollar);

  const scrotumBase = new THREE.Mesh(
    createAnatomicalScrotumGeometry({ width: 0.54, height: 0.84, depth: 0.36 }),
    new THREE.MeshPhysicalMaterial({ color: 0xcf957b, map: tex.scrotum, bumpMap: tex.scrotumBump, bumpScale: 0.02, roughness: 0.62 })
  );
  scrotumBase.rotation.y = Math.PI / 2;
  scrotumBase.rotation.z = 0.28;
  scrotumBase.position.set(-0.78, -0.44, 0);
  scrotumBase.userData.anatomyLabel = 'Bilobed Scrotum (Right & Left Testicles)';
  scrotumBase.userData.structKey = 'testis';
  root.add(scrotumBase);

  // Horizontal clinical exam orientation (Proximal = -X rooted into bodyMount, Distal Glans = +X, Dorsal = +Y)
  const model = new THREE.Group();
  model.position.set(-0.18, 0.04, 0);
  model.rotation.z = Math.PI / 2;
  model.rotation.x = -Math.PI / 2;
  root.add(model);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ae92,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.014,
    roughness: 0.54,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc7b5),
    side: THREE.DoubleSide,
  });
  const glansMat = new THREE.MeshPhysicalMaterial({
    color: 0xd88592,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.004,
    roughness: 0.28,
    clearcoat: 0.34,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffb5c2),
  });
  const innerMucosaMat = new THREE.MeshPhysicalMaterial({
    color: 0xe29aa3,
    map: tex.glans,
    roughness: 0.34,
    clearcoat: 0.18,
  });
  const bxoRingMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f9,
    bumpMap: tex.skinBump,
    bumpScale: 0.024,
    roughness: 0.66,
    transparent: true,
    opacity: 0.0,
  });
  const fissureMat = new THREE.MeshStandardMaterial({ color: 0xb91c3c, roughness: 0.55 });
  const edemaMat = new THREE.MeshPhysicalMaterial({
    color: 0xb91c3c,
    bumpMap: tex.skinBump,
    bumpScale: 0.014,
    roughness: 0.22,
    clearcoat: 0.56,
    transparent: true,
    opacity: 0.90,
  });
  const tourniquetMat = new THREE.MeshStandardMaterial({ color: 0x7f1131, roughness: 0.42 });

  // Sculpted Proximal Shaft rooted deeply into bodyMount (yTop: 1.04) & sealing watertightly into oblique coronal sulcus (yBot: -0.14)!
  const shaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.365, botRadius: 0.312, yTop: 1.04, yBot: -0.14, capTop: false }),
    skinMat
  );
  shaft.userData.anatomyLabel = 'Penile Shaft Skin (Clinical Exam Model)';
  shaft.userData.structKey = 'dorsal_nvb';
  model.add(shaft);

  // Subtle rosy coronal sulcus mucosal collar exposed cleanly at Kikiros 0 & 1
  const sulcusCollar = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.305, botRadius: 0.290, yTop: 0.06, yBot: -0.14, capTop: false, heightSegs: 12 }),
    innerMucosaMat
  );
  sulcusCollar.visible = false;
  model.add(sulcusCollar);

  // Sculpted Oblique-Corona Glans
  const glans = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.295, coronaRadius: 0.355, length: 0.82 }),
    glansMat
  );
  glans.userData.anatomyLabel = 'Glans Penis & Oblique Corona (Assess for Engorgement / BXO)';
  glans.userData.structKey = 'glans';
  model.add(glans);

  const meatus = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.082, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x6b1d2b, roughness: 0.45 })
  );
  meatus.position.set(0, -0.755, -0.068);
  meatus.rotation.x = 0.35;
  meatus.userData.anatomyLabel = 'External Urethral Meatus (Inspect for Meatal Stenosis)';
  meatus.userData.structKey = 'urethra';
  model.add(meatus);

  const frenulum = new THREE.Mesh(
    createAnatomicalFrenulumGeometry({ glansRadius: 0.295, glansLength: 0.82, retraction: 0.92, ventralTent: 0.70, shaftRadius: 0.298 }),
    innerMucosaMat
  );
  frenulum.userData.anatomyLabel = 'Ventral Frenulum of Prepuce';
  frenulum.userData.structKey = 'prepuce';
  model.add(frenulum);

  // Dynamic Prepuce Holder
  const prepuceHolder = new THREE.Group();
  model.add(prepuceHolder);
  let prepuceMesh = null;

  // Kikiros 1 subtle tight proximal waist band (behind corona when fully retracted!)
  const k1TightBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.324, 0.016, 12, 44),
    new THREE.MeshPhysicalMaterial({ color: 0xe6bfa9, roughness: 0.56 })
  );
  k1TightBand.rotation.x = Math.PI / 2;
  k1TightBand.scale.set(1.02, 0.95, 1);
  k1TightBand.position.y = 0.08;
  k1TightBand.visible = false;
  k1TightBand.userData.anatomyLabel = 'Kikiros Grade 1 Tight Preputial Ring Behind Glans';
  k1TightBand.userData.structKey = 'prepuce';
  model.add(k1TightBand);

  // Fibrotic White Porcelain Ring + Radial Fissures (BXO / Lichen Sclerosus)
  const bxoGroup = new THREE.Group();
  bxoGroup.visible = false;
  const bxoRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 20, 48), bxoRingMat);
  bxoRing.rotation.x = Math.PI / 2;
  bxoGroup.add(bxoRing);
  // Subtle radial micro-fissures characteristic of chalky fibrotic BXO orifice!
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const fiss = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.045, 0.014), fissureMat);
    fiss.position.set(Math.cos(ang) * 0.125, 0.015, Math.sin(ang) * 0.125);
    fiss.rotation.y = -ang;
    fiss.rotation.z = 0.25;
    bxoGroup.add(fiss);
  }
  bxoGroup.userData.anatomyLabel = 'Pearly-White Fibrotic BXO (Lichen Sclerosus) Scarring Ring with Radial Fissuring';
  bxoGroup.userData.structKey = 'prepuce';
  model.add(bxoGroup);

  // Acute Paraphimosis Constricting Band & Organically Lobulated Boggy Circumferential Edema Collar
  const paraGroup = new THREE.Group();
  paraGroup.visible = false;
  const constrictBand = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.030, 16, 48), tourniquetMat);
  constrictBand.rotation.x = Math.PI / 2;
  constrictBand.scale.set(1.02, 0.95, 1);
  constrictBand.position.y = 0.08;

  // Sculpted organically rippled boggy edema collar (NOT a sterile uniform donut!)
  const edemaGeo = new THREE.TorusGeometry(0.365, 0.112, 24, 52);
  const ePos = edemaGeo.attributes.position;
  for (let i = 0; i < ePos.count; i++) {
    const x = ePos.getX(i);
    const y = ePos.getY(i);
    const z = ePos.getZ(i);
    const ang = Math.atan2(y, x);
    // Ventral edema is characteristically most pronounced (gravity-dependent boggy swelling near frenulum!)
    const ventralBias = 1.0 + Math.max(0, -Math.sin(ang)) * 0.22;
    const ripple = 1.0 + Math.sin(ang * 5) * 0.045;
    ePos.setXYZ(i, x * ripple, y * ventralBias * ripple, z * (1.0 + Math.cos(ang * 3) * 0.08));
  }
  edemaGeo.computeVertexNormals();
  const edemaRing = new THREE.Mesh(edemaGeo, edemaMat);
  edemaRing.rotation.x = Math.PI / 2;
  edemaRing.position.y = -0.04;
  paraGroup.add(constrictBand, edemaRing);
  paraGroup.userData.anatomyLabel = 'Paraphimosis Constricting Ring & Boggy Venous Edema (ACUTE EMERGENCY)';
  paraGroup.userData.structKey = 'prepuce';
  model.add(paraGroup);

  // Crisp Textbook Pins with Leader Anchors
  const addPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    root.add(p);
    return p;
  };

  const pinOrifice = addPin('Preputial Orifice / Constriction Ring', [0.76, 0.64, 0.16], [0.54, 0.12, 0.04], '#d97706', 'prepuce');
  addPin('Glans & External Meatus', [0.92, -0.34, 0.18], [0.58, 0.02, 0], '#be123c', 'glans');
  addPin('Corona & Coronal Sulcus Landmark', [-0.14, 0.64, 0.14], [-0.10, 0.34, 0], '#0369a1', 'glans');

  function rebuildGrade(gradeId) {
    state.gradeId = gradeId;
    const g = PHIMOSIS_GRADES.find((item) => item.id === gradeId) || PHIMOSIS_GRADES[0];

    if (prepuceMesh) {
      prepuceHolder.remove(prepuceMesh);
      prepuceMesh.geometry.dispose();
      prepuceMesh = null;
    }

    const isPara = g.id === 'paraphimosis';
    const isRetractedNormal = g.id === 'k0' || g.id === 'k1';
    paraGroup.visible = isPara;
    k1TightBand.visible = g.id === 'k1';
    sulcusCollar.visible = isRetractedNormal || isPara;
    frenulum.visible = isRetractedNormal || isPara || g.id === 'k2';

    if (isPara) {
      glansMat.color.setHex(0x881337);
      glans.scale.set(1.12, 1.04, 1.12);
      pinOrifice.userData.anchorLocal.set(-0.22, 0.36, 0.06);
    } else {
      glansMat.color.setHex(0xd97585);
      glans.scale.set(1, 1, 1);
      pinOrifice.userData.anchorLocal.set(isRetractedNormal ? -0.18 : 0.56, isRetractedNormal ? 0.32 : 0.12, 0.04);
    }

    const useCorrugated = isRetractedNormal || isPara;
    const geo = createAnatomicalPrepuceGeometry({
      shaftRadius: 0.312,
      glansMaxRadius: 0.448,
      glansLength: 0.90,
      retraction: isPara ? 0.96 : g.retract,
      apertureFactor: isPara ? 0.72 : Math.max(0.18, g.aperture),
      corrugatedFolds: useCorrugated,
      ventralTent: useCorrugated ? 0.65 : 0.0,
      baseY: 0.14,
    });
    prepuceMesh = new THREE.Mesh(geo, skinMat);
    prepuceMesh.userData.anatomyLabel = `${g.grade}: ${g.title}`;
    prepuceMesh.userData.structKey = 'prepuce';
    prepuceHolder.add(prepuceMesh);

    if (!isPara && g.scarring > 0.3) {
      const overhang = THREE.MathUtils.lerp(0.90 * 1.12, 0.16, g.retract);
      const yTip = 0.14 + g.retract * 0.15 - overhang;
      const tipR = THREE.MathUtils.lerp(Math.max(0.052, 0.312 * 0.36 * Math.max(0.18, g.aperture)), 0.34, g.retract);
      bxoGroup.visible = true;
      bxoGroup.position.y = yTip + 0.025;
      bxoGroup.scale.setScalar(Math.max(0.55, tipR / 0.115));
      bxoRingMat.opacity = Math.min(0.96, (g.scarring - 0.15) * 1.15);
    } else {
      bxoGroup.visible = false;
    }
  }

  rebuildGrade(state.gradeId);

  return {
    root,
    state,
    defaultCamera: { pos: [0.32, 0.96, 2.95], target: [0.16, 0.04, 0] },
    presets: {
      oblique: { pos: [0.32, 0.96, 2.95], target: [0.16, 0.04, 0] },
      front_tip: { pos: [2.58, 0.40, 1.18], target: [0.42, 0.04, 0] },
      top_dorsal: { pos: [0.15, 2.65, 0.55], target: [0.15, 0.04, 0] },
    },
    setGrade(id) {
      rebuildGrade(id);
    },
    update(dt, elapsed) {
      if (state.gradeId === 'paraphimosis') {
        const pulse = 1 + Math.sin(elapsed * 4.0) * 0.032;
        edemaRing.scale.set(pulse, pulse, 1);
      }
    },
  };
}
