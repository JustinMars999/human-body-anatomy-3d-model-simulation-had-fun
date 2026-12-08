import * as THREE from 'three';
import { PHIMOSIS_GRADES } from '../../data/clinicalData.js?v=12';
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
 * TAB 4: DOCTOR-GRADE INTERACTIVE 3D PHIMOSIS (KIKIROS 0–5), BXO (LICHEN SCLEROSUS) & PARAPHIMOSIS
 * Uses sculpted oblique-corona Glans + vertex-morphed Prepuce whose orifice tightness, retraction,
 * white fibrotic BXO scarring ring, and acute Paraphimosis tourniquet edema morph accurately!
 */
export function buildPhimosisLab({ onSelect }) {
  const root = new THREE.Group();
  root.name = 'PhimosisLabRoot';
  const tex = getClinicalTextures();

  const state = {
    gradeId: 'k3',
  };

  // Clean contoured anatomical pubic-body & bilobed scrotal base (connects shaft seamlessly to the body!)
  const bodyMount = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 36, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a68a, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.01, roughness: 0.58 })
  );
  bodyMount.scale.set(0.68, 0.92, 1.18);
  bodyMount.position.set(-1.12, -0.02, 0);
  root.add(bodyMount);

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
  const bxoRingMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, bumpMap: tex.skinBump, bumpScale: 0.02, roughness: 0.68, transparent: true, opacity: 0.0 });
  const edemaMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c3c, roughness: 0.22, clearcoat: 0.52, transparent: true, opacity: 0.84 });
  const tourniquetMat = new THREE.MeshStandardMaterial({ color: 0x7f1131, roughness: 0.4 });

  // Sculpted Proximal Shaft seamlessly anchored inside the suprapubic body base (capTop: false -> blends smoothly!)
  const shaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.36, botRadius: 0.295, yTop: 0.96, yBot: 0.0, capTop: false }),
    skinMat
  );
  shaft.userData.anatomyLabel = 'Penile Shaft Skin (Clinical Exam Model)';
  shaft.userData.structKey = 'dorsal_nvb';
  model.add(shaft);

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
    createAnatomicalFrenulumGeometry({ glansRadius: 0.295, glansLength: 0.82, retraction: 0.92, ventralTent: 0.0, shaftRadius: 0.295 }),
    new THREE.MeshPhysicalMaterial({ color: 0xe0909a, map: tex.glans, roughness: 0.34, clearcoat: 0.2 })
  );
  frenulum.userData.anatomyLabel = 'Ventral Frenulum of Prepuce';
  frenulum.userData.structKey = 'prepuce';
  model.add(frenulum);

  // Dynamic Prepuce Holder
  const prepuceHolder = new THREE.Group();
  model.add(prepuceHolder);
  let prepuceMesh = null;

  // Fibrotic White Porcelain Ring (BXO / Lichen Sclerosus)
  const bxoRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 18, 44), bxoRingMat);
  bxoRing.rotation.x = Math.PI / 2;
  bxoRing.position.y = -0.88;
  bxoRing.userData.anatomyLabel = 'Pearly-White Fibrotic BXO (Lichen Sclerosus) Scarring Ring';
  bxoRing.userData.structKey = 'prepuce';
  model.add(bxoRing);

  // Acute Paraphimosis Constricting Band & Boggy Circumferential Edema Collar
  const paraGroup = new THREE.Group();
  paraGroup.visible = false;
  const constrictBand = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.034, 16, 44), tourniquetMat);
  constrictBand.rotation.x = Math.PI / 2;
  constrictBand.position.y = 0.06;
  const edemaRing = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.125, 22, 48), edemaMat);
  edemaRing.rotation.x = Math.PI / 2;
  edemaRing.position.y = -0.08;
  paraGroup.add(constrictBand, edemaRing);
  paraGroup.userData.anatomyLabel = 'Paraphimosis Constricting Ring & Boggy Venous Edema (EMERGENCY)';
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
    paraGroup.visible = isPara;

    if (isPara) {
      glansMat.color.setHex(0x881337);
      glans.scale.set(1.12, 1.04, 1.12);
      pinOrifice.userData.anchorLocal.set(-0.22, 0.34, 0.06);
    } else {
      glansMat.color.setHex(0xd97585);
      glans.scale.set(1, 1, 1);
      pinOrifice.userData.anchorLocal.set(0.54, 0.12, 0.04);
    }

    const geo = createAnatomicalPrepuceGeometry({
      shaftRadius: 0.324,
      glansMaxRadius: 0.452,
      glansLength: 0.94,
      retraction: isPara ? 0.96 : g.retract,
      apertureFactor: isPara ? 0.72 : Math.max(0.20, g.aperture),
    });
    prepuceMesh = new THREE.Mesh(geo, skinMat);
    prepuceMesh.userData.anatomyLabel = `${g.grade}: ${g.title}`;
    prepuceMesh.userData.structKey = 'prepuce';
    prepuceHolder.add(prepuceMesh);

    if (!isPara && g.scarring > 0.3) {
      const overhang = THREE.MathUtils.lerp(0.94 * 1.12, 0.16, g.retract);
      const yTip = 0.03 + g.retract * 0.15 - overhang;
      const tipR = THREE.MathUtils.lerp(Math.max(0.052, 0.324 * 0.36 * Math.max(0.20, g.aperture)), 0.34, g.retract);
      bxoRing.visible = true;
      bxoRing.position.y = yTip + 0.02;
      bxoRing.scale.setScalar(Math.max(0.45, tipR / 0.14));
      bxoRingMat.opacity = Math.min(0.95, (g.scarring - 0.2) * 1.15);
    } else {
      bxoRing.visible = false;
    }
  }

  rebuildGrade(state.gradeId);

  return {
    root,
    state,
    defaultCamera: { pos: [0.32, 0.96, 2.85], target: [0.16, 0.04, 0] },
    presets: {
      oblique: { pos: [0.32, 0.96, 2.85], target: [0.16, 0.04, 0] },
      front_tip: { pos: [2.35, 0.28, 0.85], target: [0.42, 0.04, 0] },
      top_dorsal: { pos: [0.15, 2.65, 0.55], target: [0.15, 0.04, 0] },
    },
    setGrade(id) {
      rebuildGrade(id);
    },
    update(dt, elapsed) {
      if (state.gradeId === 'paraphimosis') {
        const pulse = 1 + Math.sin(elapsed * 4.2) * 0.035;
        edemaRing.scale.set(pulse, pulse, 1);
      }
    },
  };
}
