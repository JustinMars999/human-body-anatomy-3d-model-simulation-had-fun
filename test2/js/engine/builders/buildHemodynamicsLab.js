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
 * Procedural 512x512 Sponge-Like Cavernosal Trabecular Sinusoid Honeycomb Texture
 * (used on both Transverse Cross-Section & Longitudinal Mid-Sagittal Split!)
 */
function createHoneycombSinusoidTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich pink-crimson fibromuscular trabecular stroma
  const bg = ctx.createRadialGradient(256, 256, 12, 256, 256, 256);
  bg.addColorStop(0, '#c86670');
  bg.addColorStop(0.65, '#b64f5c');
  bg.addColorStop(1, '#8c3342');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Radiating sponge-like vascular sinusoidal pores (smaller near periphery, larger centrally!)
  const rings = 9;
  for (let r = 1; r <= rings; r++) {
    const rad = r * 25.5;
    const count = Math.max(8, Math.round(r * 6.8));
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (r % 2) * 0.22;
      const jx = Math.sin(r * 13 + i * 7) * 3.5;
      const jy = Math.cos(r * 11 + i * 5) * 3.5;
      const px = 256 + Math.cos(ang) * rad + jx;
      const py = 256 + Math.sin(ang) * rad + jy;
      const pr = (9.5 - r * 0.42) * (0.85 + 0.3 * Math.abs(Math.sin(i * 3.7 + r)));

      // Pore cavity
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * 0.84, ang, 0, Math.PI * 2);
      ctx.fillStyle = '#5e1422';
      ctx.fill();

      // Delicate trabecular highlight rim
      ctx.strokeStyle = 'rgba(244, 178, 186, 0.46)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Central Deep Cavernosal Artery lumen ring
  ctx.beginPath();
  ctx.arc(256, 256, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#e8959e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(256, 256, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#4a0c16';
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * TAB 6: VASCULAR HEMODYNAMICS, DUAL-PLANE CROSS-SECTION & BLOOD-FLOW PHYSIOLOGY LAB (v22)
 * Strictly clinical medical-school physiology & urology trainer (Guyton & Hall · Campbell-Walsh · NHS/BAUS):
 *  - Mode A ('whole'): Whole 3D Specimen showing Flaccid -> Rigid Tumescence + Uncircumcised gliding vs. Circumcised skin stretch
 *  - Mode B ('axial'): Stepped Telescoping Transverse Cross-Section with lifting dorsal flaps, honeycomb trabecular sinusoids
 *                      flooding with glossy crimson blood, compressing Subtunical Emissary Veins (Veno-Occlusive Lock),
 *                      animated blood-flow particles, and glowing active-layer highlight!
 *  - Mode C ('sagittal'): Longitudinal Mid-Sagittal Split Cutaway tracing Urethra -> Navicular Fossa -> Meatus,
 *                         Corpus Cavernosum + white Tunica Albuginea + Cavernosal/Helicinal Arteries,
 *                         Corpus Spongiosum -> Glans, Bulbospongiosus/Ischiocavernosus muscles & Uncircumcised/Circumcised fold!
 */
export function buildHemodynamicsLab({ onSelect }) {
  const root = new THREE.Group();
  root.name = 'HemodynamicsLabRoot';
  const tex = getClinicalTextures();
  const honeycombTex = createHoneycombSinusoidTexture();

  const state = {
    viewMode: 'axial', // 'whole' | 'axial' | 'sagittal' (opens directly on high-impact Transverse Cross-Section or user switches!)
    anatomyMode: 'intact', // 'intact' | 'circumcised'
    tumescence: 0.35, // 0..1 (0 = Flaccid Sympathetic, 1 = Rigid Tumescence Veno-Occlusive Lock)
    playing: false,
    playDir: 1,
    highlightLayer: 'none', // 'none' | 'skin' | 'dartos' | 'bucks' | 'albuginea' | 'cavernosa' | 'spongiosum'
  };

  // Shared Medical PBR Materials
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ae92,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.012,
    roughness: 0.54,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffc7b5),
    side: THREE.DoubleSide,
  });
  const bodySkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9a68a,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.01,
    roughness: 0.58,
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
  const glansMat = new THREE.MeshPhysicalMaterial({
    color: 0xd88592,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.004,
    roughness: 0.28,
    clearcoat: 0.34,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffb5c2),
    side: THREE.DoubleSide,
  });
  const cuffMat = new THREE.MeshPhysicalMaterial({
    color: 0xe29aa3,
    map: tex.glans,
    roughness: 0.36,
    sheen: 0.30,
    sheenColor: new THREE.Color(0xffc0cb),
    side: THREE.DoubleSide,
  });
  const dartosMat = new THREE.MeshPhysicalMaterial({
    color: 0xdf9e92,
    map: tex.muscle,
    bumpMap: tex.skinBump,
    bumpScale: 0.015,
    roughness: 0.34,
    clearcoat: 0.28,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const bucksMat = new THREE.MeshPhysicalMaterial({
    color: 0xeff3f7,
    roughness: 0.32,
    clearcoat: 0.26,
    transparent: true,
    opacity: 0.90,
    side: THREE.DoubleSide,
  });
  const albugineaMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6f8,
    map: tex.albuginea,
    roughness: 0.24,
    clearcoat: 0.38,
    side: THREE.DoubleSide,
  });
  const cavWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xc25c6a,
    map: tex.cavernosa,
    bumpMap: tex.skinBump,
    bumpScale: 0.014,
    roughness: 0.34,
    clearcoat: 0.32,
    side: THREE.DoubleSide,
  });
  const cavFaceMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9808a,
    map: honeycombTex,
    roughness: 0.36,
    clearcoat: 0.24,
    side: THREE.DoubleSide,
  });
  const bloodFillMat = new THREE.MeshPhysicalMaterial({
    color: 0x991122,
    emissive: 0x4c0512,
    emissiveIntensity: 0.22,
    roughness: 0.10,
    clearcoat: 0.88,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.0,
  });
  const spongMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6a6a8,
    map: tex.glans,
    bumpMap: tex.skinBump,
    bumpScale: 0.010,
    roughness: 0.44,
    clearcoat: 0.16,
    side: THREE.DoubleSide,
  });
  const urethraMat = new THREE.MeshStandardMaterial({ color: 0x5c1826, roughness: 0.42, side: THREE.DoubleSide });
  const artMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.24, clearcoat: 0.34 });
  const veinMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.24, clearcoat: 0.34 });
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
  const muscleMat = new THREE.MeshPhysicalMaterial({ color: 0xb43b42, map: tex.muscle, bumpMap: tex.muscleBump, bumpScale: 0.018, roughness: 0.50, side: THREE.DoubleSide });
  const boneMat = new THREE.MeshPhysicalMaterial({ color: 0xebe3d2, map: tex.bone, roughness: 0.54 });
  const ligMat = new THREE.MeshPhysicalMaterial({ color: 0xe5ddc8, roughness: 0.48 });
  const glowRingMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.0 });

  // Sub-view root containers
  const wholeGroup = new THREE.Group();
  const axialGroup = new THREE.Group();
  const sagittalGroup = new THREE.Group();
  root.add(wholeGroup, axialGroup, sagittalGroup);

  // =========================================================================
  // VIEW A: WHOLE 3D SPECIMEN — REALISTIC FLACCID (-62°) -> RIGID (+36°) BIOMECHANICS + INTACT vs CIRCUMCISED
  // Silky-smooth sculpted anterior pelvic & upper-thigh contour (zero blocky facets, zero root bulge, zero scrotum clipping!)
  // =========================================================================
  const bodyGeo = new THREE.CylinderGeometry(0.86, 0.82, 2.76, 64, 40, false);
  const bPos = bodyGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    let bx = bPos.getX(i);
    const by = bPos.getY(i);
    const bz = bPos.getZ(i);
    // Only sculpt the anterior (+X) clinical profile silhouette cleanly
    if (bx > 0) {
      const frontWeight = bx / 0.86;
      // Gentle suprapubic mons pubis contour around y = +0.26, tapering smoothly back into anterior perineum/thigh below y = -0.35
      const mons = Math.exp(-Math.pow((by - 0.28) / 0.42, 2)) * 0.055;
      const perinealRecess = by < -0.18 ? -Math.min(0.16, (-0.18 - by) * 0.16) : 0;
      bx += (mons + perinealRecess) * frontWeight;
    }
    // Slight anatomical lateral width compression for realistic sagittal flank depth
    bPos.setXYZ(i, bx, by, bz * 0.86);
  }
  bodyGeo.computeVertexNormals();
  const wholeBody = new THREE.Mesh(bodyGeo, bodySkinMat);
  wholeBody.position.set(-1.50, 0.0, 0);
  tagTree(wholeBody, 'Anterior Lower Abdominal & Suprapubic Soft-Tissue Wall', 'pelvic_body');
  wholeGroup.add(wholeBody);

  // Subtle recessed penile-root skin fillet (seamless transition into pubic wall — ZERO bulbous lump or pipe rim!)
  const wholeRootBlend = new THREE.Mesh(new THREE.SphereGeometry(0.285, 32, 24), bodySkinMat);
  wholeRootBlend.scale.set(0.76, 0.90, 0.96);
  wholeRootBlend.position.set(-0.68, 0.04, 0);
  wholeGroup.add(wholeRootBlend);

  // Bilobed Scrotum hanging cleanly posteriorly/inferiorly behind the dependent flaccid shaft (ZERO clipping at 0%!)
  const wholeScrotum = new THREE.Mesh(createAnatomicalScrotumGeometry({ width: 0.46, height: 0.78, depth: 0.34 }), scrotumMat);
  wholeScrotum.rotation.y = Math.PI / 2;
  wholeScrotum.rotation.z = 0.06;
  wholeScrotum.position.set(-0.72, -0.52, 0);
  tagTree(wholeScrotum, 'Bilobed Scrotum (Hanging Cleanly Posterior/Inferior to Penile Root)', 'testis');
  wholeGroup.add(wholeScrotum);

  // Pivot seated cleanly inside anterior pubic wall (-0.68 vs wall -0.62) so proximal rim NEVER pokes out at -62° or +36°!
  const wholePivot = new THREE.Group();
  wholePivot.position.set(-0.68, 0.04, 0);
  wholeGroup.add(wholePivot);

  const wholeFrame = new THREE.Group();
  wholeFrame.rotation.z = Math.PI / 2;
  wholeFrame.rotation.x = -Math.PI / 2;
  wholePivot.add(wholeFrame);

  // Dynamic Whole Penile Shaft (rooted deeply inside pubic wall at yTop = 0.24 -> distal yBot = -0.98)
  const wholeShaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.282, botRadius: 0.264, yTop: 0.24, yBot: -0.98, capTop: false, looseFolds: 0.12 }),
    skinMat
  );
  tagTree(wholeShaft, 'Penile Shaft Skin (Corpora Cavernosa Volume Expansion)', 'corpora_cavernosa');
  wholeFrame.add(wholeShaft);

  // Circumcised 5 mm Inner Mucosal Cuff + Healed Scar Line (seamless radius continuity with shaft & glans!)
  const wholeCuff = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.264, botRadius: 0.254, yTop: -0.74, yBot: -0.96, capTop: false, heightSegs: 14 }),
    cuffMat
  );
  const wholeScar = new THREE.Mesh(
    new THREE.TorusGeometry(0.262, 0.007, 12, 44),
    new THREE.MeshStandardMaterial({ color: 0xb26d74, roughness: 0.52 })
  );
  wholeScar.rotation.x = Math.PI / 2;
  wholeScar.scale.set(1.02, 0.95, 1);
  wholeScar.position.y = -0.74;
  tagTree(wholeCuff, 'Preserved Inner Mucosal Cuff & Healed Circumcision Scar (Taut Mobility)', 'prepuce');
  wholeFrame.add(wholeCuff, wholeScar);

  const wholeGlans = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.250, coronaRadius: 0.282, length: 0.56 }),
    glansMat
  );
  wholeGlans.position.y = -0.84;
  tagTree(wholeGlans, 'Glans Penis (Cushioned Low-Pressure Corpus Spongiosum Expansion)', 'glans');
  wholeFrame.add(wholeGlans);

  const wholeMeatus = new THREE.Mesh(
    new THREE.BoxGeometry(0.013, 0.066, 0.013),
    urethraMat
  );
  // Attached as child of wholeGlans so it ALWAYS follows dorsal curvature cleanly (zero floating stick!)
  wholeMeatus.position.set(0, -0.515, -0.050);
  wholeMeatus.rotation.x = 0.35;
  wholeGlans.add(wholeMeatus);

  const wholeFren = new THREE.Mesh(
    createAnatomicalFrenulumGeometry({ glansRadius: 0.250, glansLength: 0.56, retraction: 0.92, ventralTent: 0.65, shaftRadius: 0.264 }),
    cuffMat
  );
  wholeFren.position.y = -0.84;
  wholeFrame.add(wholeFren);

  const wholePrepuceHolder = new THREE.Group();
  wholePrepuceHolder.position.y = -0.84;
  wholeFrame.add(wholePrepuceHolder);
  let wholePrepuceMesh = null;

  const addPinTo = (grp, text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    grp.add(p);
    return p;
  };

  const wPinGlans = addPinTo(wholeGroup, 'Glans Penis (Low-Pressure Cushion)', [1.18, 0.68, 0.18], [0.72, 0.16, 0.06], '#be123c', 'glans');
  const wPinPrepuce = addPinTo(wholeGroup, 'Prepuce / Cutaneous Gliding Mobility', [0.92, -0.54, 0.22], [0.36, -0.02, 0.14], '#0f766e', 'prepuce');
  const wPinShaft = addPinTo(wholeGroup, 'Expanding Corpora Cavernosa', [0.02, 0.78, 0.18], [-0.16, 0.18, 0.08], '#0369a1', 'corpora_cavernosa');
  addPinTo(wholeGroup, 'Bilobed Scrotum (Inferior Base)', [-0.94, -0.88, 0.16], [-0.74, -0.54, 0.18], '#b45309', 'testis');

  // =========================================================================
  // VIEW B: STEPPED TRANSVERSE (AXIAL) CROSS-SECTION + LIVE BLOOD FLOW & VENO-OCCLUSIVE LOCK
  // Faithfully captures the 4 stepped-cutaway & blood-filling reference frames!
  // =========================================================================
  const axialModel = new THREE.Group();
  axialModel.position.set(0, -0.02, 0);
  axialGroup.add(axialModel);

  // Orient cylinder along Z axis: Back = -Z, Front Cutaway Face = +Z (facing camera!), Dorsal = +Y, Ventral = -Y!
  // 1. OUTER CUTANEOUS SKIN (backmost stepped cylinder + gently peeled dorsal & ventral flaps!)
  const axSkinCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 1.05, 52, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    skinMat
  );
  axSkinCyl.rotation.x = Math.PI / 2;
  axSkinCyl.position.set(0, 0, -0.78);
  // Peeling dorsal skin flap lifting softly upward
  const axSkinFlap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.04, 1.04, 0.56, 24, 1, true, -0.45, 0.90),
    skinMat
  );
  axSkinFlap.rotation.x = Math.PI / 2 - 0.34;
  axSkinFlap.position.set(0, 0.24, -0.92);
  const axSkinGroup = new THREE.Group();
  axSkinGroup.add(axSkinCyl, axSkinFlap);
  tagTree(axSkinGroup, 'Layer 1: Outer Penile Cutaneous Skin (Mobile Elastic Sheath)', 'prepuce');
  axialModel.add(axSkinGroup);

  // 2. SUPERFICIAL DARTOS FASCIA & SMOOTH MUSCLE (stepped glistening loose areolar layer — "第二层是一片疏松的组织膜"!)
  const axDartosCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 1.30, 52, 1, true),
    dartosMat
  );
  axDartosCyl.rotation.x = Math.PI / 2;
  axDartosCyl.position.set(0, 0, -0.46);
  const axDartosRim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.022, 12, 52), dartosMat);
  axDartosRim.position.set(0, 0, 0.19);
  const axDartosGroup = new THREE.Group();
  axDartosGroup.add(axDartosCyl, axDartosRim);
  tagTree(axDartosGroup, 'Layer 2: Superficial (Dartos) Fascia — Loose Areolar Tissue & Smooth Muscle', 'dorsal_nvb');
  axialModel.add(axDartosGroup);

  // 3. DEEP BUCK'S FASCIA + LIFTING DORSAL FLAP + DORSAL NEUROVASCULAR BUNDLE!
  const axBucksCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.80, 0.80, 1.55, 52, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    bucksMat
  );
  axBucksCyl.rotation.x = Math.PI / 2;
  axBucksCyl.position.set(0, 0, -0.18);
  const axBucksRim = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.024, 12, 52), bucksMat);
  axBucksRim.position.set(0, 0, 0.59);

  // Lifting dorsal Buck's fascia flap exposing the Dorsal NVB cleanly (exact Frame 1 & Frame 4 signature!)
  const axBucksFlap = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.045, 0.92),
    bucksMat
  );
  axBucksFlap.position.set(0, 0.94, 0.06);
  axBucksFlap.rotation.x = -0.16;

  const axBucksGroup = new THREE.Group();
  axBucksGroup.add(axBucksCyl, axBucksRim, axBucksFlap);
  tagTree(axBucksGroup, 'Layer 3: Deep Penile Fascia (Buck’s Fascia — Encloses Dorsal NVB & Erectile Bodies)', 'dorsal_nvb');
  axialModel.add(axBucksGroup);

  // Dorsal Neurovascular Bundle (Deep Dorsal Vein [center blue] + Paired Dorsal Arteries [red] + Paired Dorsal Nerves [yellow])
  const axNvbGroup = new THREE.Group();
  const deepDorsalVein = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 1.75, 20), veinMat);
  deepDorsalVein.rotation.x = Math.PI / 2;
  deepDorsalVein.position.set(0, 0.58, -0.02);
  axNvbGroup.add(deepDorsalVein);

  [-1, 1].forEach((side) => {
    const dArt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), artMat);
    dArt.rotation.x = Math.PI / 2;
    dArt.position.set(side * 0.165, 0.59, -0.02);
    const dNrv = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 1.75, 14), nerveMat);
    dNrv.rotation.x = Math.PI / 2;
    dNrv.position.set(side * 0.265, 0.56, -0.02);
    axNvbGroup.add(dArt, dNrv);
  });
  tagTree(axNvbGroup, 'Dorsal Neurovascular Bundle (Deep Dorsal Vein, Paired Dorsal Arteries & Nerves S2–S4)', 'dorsal_nvb');
  axialModel.add(axNvbGroup);

  // 4. PAIRED CORPORA CAVERNOSA + THICK WHITE TUNICA ALBUGINEA ("THE VENO-OCCLUSIVE LOCK!") + BLOOD FILLING!
  const axAlbugineaGroup = new THREE.Group();
  const axCavernosaGroup = new THREE.Group();
  const cavMeshes = [];
  const bloodFillDiscs = [];
  const cavArteryMeshes = [];
  const emissaryVeins = [];

  [-1, 1].forEach((side) => {
    const cx = side * 0.37;
    const cy = 0.14;

    // Thick Pearly-White Tunica Albuginea Ring & Sleeve (Inelastic Collagenous Coat — locks veins shut!)
    const albCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.365, 0.365, 1.72, 36, 1, true), albugineaMat);
    albCyl.rotation.x = Math.PI / 2;
    albCyl.scale.set(0.96, 1.0, 1.12);
    albCyl.position.set(cx, cy, 0.04);

    const albFrontRing = new THREE.Mesh(new THREE.TorusGeometry(0.352, 0.036, 16, 44), albugineaMat);
    albFrontRing.scale.set(0.96, 1.12, 1.0);
    albFrontRing.position.set(cx, cy, 0.90);
    axAlbugineaGroup.add(albCyl, albFrontRing);

    // Expanding Corpus Cavernosum body + Textured Honeycomb Front Face
    const cavUnit = new THREE.Group();
    cavUnit.position.set(cx, cy, 0.04);

    const cavBody = new THREE.Mesh(new THREE.CylinderGeometry(0.318, 0.318, 1.70, 32), cavWallMat);
    cavBody.rotation.x = Math.PI / 2;
    cavBody.scale.set(0.95, 1.0, 1.10);

    const cavFrontFace = new THREE.Mesh(new THREE.CircleGeometry(0.318, 40), cavFaceMat);
    cavFrontFace.scale.set(0.95, 1.10, 1);
    cavFrontFace.position.set(0, 0, 0.858);

    // Glossy Crimson Blood-Fill Overlay expanding radially outward from Central Cavernosal Artery as tumescence rises!
    const bloodDisc = new THREE.Mesh(new THREE.CircleGeometry(0.312, 40), bloodFillMat);
    bloodDisc.scale.set(0.95, 1.10, 1);
    bloodDisc.position.set(0, 0, 0.865);
    bloodFillDiscs.push(bloodDisc);

    // Central Deep Cavernosal Artery (dilates visibly from flaccid -> tumescent!)
    const cavArt = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.74, 16), artMat);
    cavArt.rotation.x = Math.PI / 2;
    cavArt.position.set(0, 0, 0.01);
    cavArteryMeshes.push(cavArt);

    cavUnit.add(cavBody, cavFrontFace, bloodDisc, cavArt);
    cavMeshes.push(cavUnit);
    axCavernosaGroup.add(cavUnit);

    // 3 Subtunical Emissary Veins per side tucked cleanly between Corpus Cavernosum & Tunica Albuginea!
    // Physically flatten/compress shut against Tunica Albuginea as intracavernosal pressure rises (Veno-Occlusive Lock!)
    [0.55, 1.35, 2.25].forEach((angOffset) => {
      const ang = side > 0 ? angOffset : Math.PI - angOffset;
      const vx = cx + Math.cos(ang) * 0.334;
      const vy = cy + Math.sin(ang) * 0.382;
      const eVein = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.66, 12), veinMat);
      eVein.rotation.x = Math.PI / 2;
      eVein.position.set(vx, vy, 0.04);
      eVein.rotation.z = ang - Math.PI / 2;
      eVein.userData.anatomyLabel = 'Subtunical Emissary Vein (Compressed Shut Against Tunica Albuginea = Veno-Occlusive Lock!)';
      eVein.userData.structKey = 'corpora_cavernosa';
      emissaryVeins.push(eVein);
      axAlbugineaGroup.add(eVein);
    });
  });

  // Midline Pectiniform Septum bridging both Corpora Cavernosa
  const septum = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.56, 1.72), albugineaMat);
  septum.position.set(0, 0.14, 0.04);
  axAlbugineaGroup.add(septum);

  tagTree(axAlbugineaGroup, 'Layer 4: Tunica Albuginea (Inelastic White Collagen Coat — Veno-Occlusive Lock!)', 'corpora_cavernosa');
  tagTree(axCavernosaGroup, 'Paired Corpora Cavernosa (Trabecular Honeycomb Sinusoids & Deep Cavernosal Arteries)', 'corpora_cavernosa');
  axialModel.add(axAlbugineaGroup, axCavernosaGroup);

  // 5. VENTRAL CORPUS SPONGIOSUM & CENTRAL SPONGY URETHRA (Remains Cushioned & Open!)
  const axSpongGroup = new THREE.Group();
  axSpongGroup.position.set(0, -0.44, 0.06);

  const spongAlb = new THREE.Mesh(new THREE.TorusGeometry(0.276, 0.022, 14, 40), albugineaMat);
  spongAlb.position.set(0, 0, 0.84);
  const spongCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 1.68, 32), spongMat);
  spongCyl.rotation.x = Math.PI / 2;
  const spongFace = new THREE.Mesh(new THREE.CircleGeometry(0.265, 36), spongMat);
  spongFace.position.set(0, 0, 0.845);

  const urethraRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 12, 28), cuffMat);
  urethraRing.position.set(0, 0, 0.852);
  const urethraLumen = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), urethraMat);
  urethraLumen.position.set(0, 0, 0.856);

  axSpongGroup.add(spongAlb, spongCyl, spongFace, urethraRing, urethraLumen);
  tagTree(axSpongGroup, 'Ventral Corpus Spongiosum & Central Spongy Urethra (Low-Pressure Urethral Cushion)', 'corpus_spongiosum');
  axialModel.add(axSpongGroup);

  // 6. GLOWING ACTIVE-LAYER HIGHLIGHT RING (matches Reference Frame 3!)
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.89, 0.036, 14, 56), glowRingMat);
  glowRing.position.set(0, 0, 0.22);
  axialModel.add(glowRing);

  // 7. ANIMATED 3D BLOOD FLOW PARTICLES (Red Arterial Inflow + Blue Venous Outflow!)
  const axialParticles = [];
  const redPartMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c });
  const bluePartMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
  const partGeo = new THREE.SphereGeometry(0.022, 8, 8);

  // 24 Arterial Inflow particles radiating outward from both Deep Cavernosal Arteries into sinusoids!
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(partGeo, redPartMat);
    const side = i < 12 ? -1 : 1;
    const ang = ((i % 12) / 12) * Math.PI * 2;
    axialModel.add(m);
    axialParticles.push({ mesh: m, type: 'arterial', side, ang, phase: (i % 6) / 6 });
  }
  // 12 Venous Outflow particles streaming through Subtunical Emissary Veins -> Deep Dorsal Vein (slow & stop when locked!)
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(partGeo, bluePartMat);
    const side = i < 6 ? -1 : 1;
    axialModel.add(m);
    axialParticles.push({ mesh: m, type: 'venous', side, phase: (i % 6) / 6 });
  }

  // Clean Axial Cross-Section Clinical Pins
  addPinTo(axialGroup, 'Deep Dorsal Vein, Arteries & Nerves', [-0.96, 0.94, 0.30], [0.0, 0.58, 0.85], '#2563eb', 'dorsal_nvb');
  addPinTo(axialGroup, 'Skin → Loose Dartos → Buck’s Fascia', [-1.22, 0.36, 0.24], [-0.88, 0.24, 0.16], '#d97706', 'dorsal_nvb');
  addPinTo(axialGroup, 'Tunica Albuginea (Veno-Occlusive Lock)', [1.14, 0.88, 0.30], [0.62, 0.44, 0.88], '#0369a1', 'corpora_cavernosa');
  addPinTo(axialGroup, 'Corpora Cavernosa & Cavernosal Artery', [1.22, 0.24, 0.36], [0.37, 0.14, 0.88], '#be123c', 'corpora_cavernosa');
  addPinTo(axialGroup, 'Subtunical Emissary Veins', [1.16, -0.34, 0.30], [0.68, -0.02, 0.82], '#1d4ed8', 'corpora_cavernosa');
  addPinTo(axialGroup, 'Corpus Spongiosum & Spongy Urethra', [-0.94, -0.82, 0.30], [0.0, -0.44, 0.86], '#0f766e', 'urethra');

  // =========================================================================
  // VIEW C: LONGITUDINAL (MID-SAGITTAL) SPLIT CUTAWAY — LENGTHWISE BASE-TO-TIP LECTURE VIEW!
  // Splits cleanly down the middle (like slicing a banana lengthwise!) showing:
  // Pubic Symphysis + Suspensory Ligament + Bulbospongiosus/Ischiocavernosus + Tunica Albuginea
  // + Corpus Cavernosum + Cavernosal/Helicinal Arteries + Spongy Urethra -> Navicular Fossa -> Meatus!
  // =========================================================================
  const sagModel = new THREE.Group();
  sagModel.position.set(-0.08, -0.02, 0);
  sagittalGroup.add(sagModel);

  // 1. Pubic Symphysis Bone & Suspensory Ligament at Proximal Dorsal Root
  const pubicBone = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.32), boneMat);
  pubicBone.position.set(-1.38, 0.56, -0.06);
  pubicBone.rotation.z = -0.22;
  tagTree(pubicBone, 'Pubic Symphysis (Bony Anchor of Penile Root)', 'pelvis');

  const suspLig = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.18), ligMat);
  suspLig.position.set(-1.08, 0.44, -0.04);
  suspLig.rotation.z = 0.28;
  tagTree(suspLig, 'Suspensory Ligament of Penis (Anchors Buck’s Fascia to Pubic Symphysis)', 'pelvic_body');

  // 2. Perineal Root Muscles (Bulbospongiosus wrapping Urethral Bulb + Ischiocavernosus wrapping Crus!)
  const bulboMusc = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 18, 0, Math.PI, 0, Math.PI),
    muscleMat
  );
  bulboMusc.scale.set(1.45, 0.72, 0.82);
  bulboMusc.rotation.y = Math.PI;
  bulboMusc.position.set(-1.06, -0.34, 0);
  tagTree(bulboMusc, 'Bulbospongiosus Muscle (Compresses Urethral Bulb for Ejaculation & Terminal Voiding)', 'perineal_muscles');

  const ischioMusc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.68, 18), muscleMat);
  ischioMusc.rotation.z = Math.PI / 2 - 0.34;
  ischioMusc.position.set(-1.26, 0.08, -0.14);
  tagTree(ischioMusc, 'Ischiocavernosus Muscle (Compresses Crura to Boost Peak Rigidity)', 'perineal_muscles');

  sagModel.add(pubicBone, suspLig, bulboMusc, ischioMusc);

  // 3. Longitudinal Split Shaft & Glans (Half-Cutaway facing +Z camera cleanly!)
  const sagDynamic = new THREE.Group();
  sagDynamic.position.set(-0.96, 0.04, 0);
  sagModel.add(sagDynamic);

  // Outer back-half cutaneous skin shell (split open on +Z face so ALL internal structures are crystal clear!)
  const sagSkinShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 1.72, 32, 1, true, Math.PI * 0.5, Math.PI),
    skinMat
  );
  sagSkinShell.rotation.z = -Math.PI / 2;
  sagSkinShell.position.set(0.84, 0.02, 0);
  tagTree(sagSkinShell, 'Penile Shaft Skin & Superficial Dartos Fascia (Longitudinal Split)', 'prepuce');

  // Dorsal Neurovascular Bundle running lengthwise along top border under Buck's Fascia
  const sagDorsalVein = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.76, 12), veinMat);
  sagDorsalVein.rotation.z = Math.PI / 2;
  sagDorsalVein.position.set(0.86, 0.39, 0.02);
  const sagDorsalArt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.76, 10), artMat);
  sagDorsalArt.rotation.z = Math.PI / 2;
  sagDorsalArt.position.set(0.86, 0.43, -0.02);
  const sagDorsalNrv = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.76, 10), nerveMat);
  sagDorsalNrv.rotation.z = Math.PI / 2;
  sagDorsalNrv.position.set(0.86, 0.35, -0.03);
  tagTree(sagDorsalVein, 'Deep Dorsal Vein & Dorsal Neurovascular Bundle (Longitudinal Course)', 'dorsal_nvb');

  // Thick Pearly-White Tunica Albuginea ("White Fibrous Coat") capping Corpus Cavernosum dorsally, distally & ventrally!
  const sagAlbTop = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.048, 0.34), albugineaMat);
  sagAlbTop.position.set(0.84, 0.31, -0.14);
  const sagAlbBot = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.042, 0.34), albugineaMat);
  sagAlbBot.position.set(0.82, -0.05, -0.14);
  const sagAlbTip = new THREE.Mesh(new THREE.SphereGeometry(0.195, 22, 16, 0, Math.PI, 0, Math.PI), albugineaMat);
  sagAlbTip.rotation.y = Math.PI;
  sagAlbTip.position.set(1.70, 0.13, 0);
  tagTree(sagAlbTop, 'Tunica Albuginea (Thick White Fibrous Coat Capping Corpus Cavernosum)', 'corpora_cavernosa');

  // Longitudinal Corpus Cavernosum Chamber (textured honeycomb + dynamic crimson engorgement!)
  const sagCavMat = cavFaceMat.clone();
  const sagCav = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.33, 0.32), sagCavMat);
  sagCav.position.set(0.84, 0.13, -0.16);
  const sagCavBlood = new THREE.Mesh(new THREE.PlaneGeometry(1.70, 0.31), bloodFillMat);
  sagCavBlood.position.set(0.84, 0.13, 0.004);
  tagTree(sagCav, 'Corpus Cavernosum (Longitudinal Sinusoidal Chamber)', 'corpora_cavernosa');

  // Deep Cavernosal Artery coursing lengthwise inside Corpus Cavernosum + Coiled Helicinal Arteries!
  const sagCavArt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 1.72, 12), artMat);
  sagCavArt.rotation.z = Math.PI / 2;
  sagCavArt.position.set(0.84, 0.13, 0.012);
  tagTree(sagCavArt, 'Deep Cavernosal Artery & Coiled Helicinal Arteries', 'corpora_cavernosa');

  const sagHelicinals = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const hx = 0.16 + i * 0.195;
    [-1, 1].forEach((dir) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hx, 0.13, 0.015),
        new THREE.Vector3(hx + 0.03, 0.13 + dir * 0.06, 0.018),
        new THREE.Vector3(hx - 0.02, 0.13 + dir * 0.11, 0.018),
      ]);
      sagHelicinals.add(new THREE.Mesh(new THREE.TubeGeometry(hCurve, 10, 0.008, 6, false), artMat));
    });
  }
  tagTree(sagHelicinals, 'Coiled Helicinal Arteries (Dilate via NO/cGMP to Flood Sinusoids)', 'corpora_cavernosa');

  // Continuous Ventral Corpus Spongiosum expanding smoothly from Urethral Bulb -> Distal Glans Penis!
  const sagSpong = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.24, 0.30), spongMat);
  sagSpong.position.set(0.86, -0.19, -0.15);
  tagTree(sagSpong, 'Corpus Spongiosum (Ventral Erectile Column Enclosing Spongy Urethra)', 'corpus_spongiosum');

  // Half-Cutaway Glans Penis at Distal Tip (expanding seamlessly out of Corpus Spongiosum!)
  const sagGlansHalf = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 24, 0, Math.PI, 0, Math.PI),
    glansMat
  );
  sagGlansHalf.rotation.y = Math.PI;
  sagGlansHalf.scale.set(1.58, 0.94, 0.85);
  sagGlansHalf.position.set(1.76, 0.02, 0);
  tagTree(sagGlansHalf, 'Glans Penis (Distal Expansion of Corpus Spongiosum)', 'glans');

  // Continuous Spongy Urethra -> Distal Navicular Fossa -> External Urethral Meatus!
  const urethraCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -0.26, 0.008),
    new THREE.Vector3(0.45, -0.19, 0.008),
    new THREE.Vector3(1.52, -0.16, 0.008),
    new THREE.Vector3(2.04, -0.08, 0.008),
    new THREE.Vector3(2.38, -0.02, 0.008),
  ]);
  const sagUrethra = new THREE.Mesh(new THREE.TubeGeometry(urethraCurve, 36, 0.036, 12, false), urethraMat);
  // Distal expanded Navicular Fossa (Fossa Navicularis) inside Glans!
  const navFossa = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), urethraMat);
  navFossa.scale.set(1.65, 0.85, 0.45);
  navFossa.position.set(2.12, -0.05, 0.012);
  tagTree(sagUrethra, 'Spongy (Penile) Urethra & Navicular Fossa -> External Meatus', 'urethra');
  tagTree(navFossa, 'Fossa Navicularis (Distal Urethral Expansion inside Glans)', 'urethra');

  // Uncircumcised Double-Layered Prepuce Fold (rounded anatomical lip fold at coronal sulcus when intact!)
  const sagPrepuceFold = new THREE.Group();
  const prepTop = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.34, 8, 16), skinMat);
  prepTop.rotation.z = Math.PI / 2 - 0.14;
  prepTop.position.set(1.78, 0.42, -0.06);
  const prepBot = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.32, 8, 16), skinMat);
  prepBot.rotation.z = Math.PI / 2 + 0.14;
  prepBot.position.set(1.76, -0.38, -0.06);
  tagTree(sagPrepuceFold, 'Double-Layered Prepuce Fold & Preputial Space (Uncircumcised Longitudinal View)', 'prepuce');
  sagPrepuceFold.add(prepTop, prepBot);

  // Animated Longitudinal Arterial Inflow Particles coursing along Cavernosal Artery!
  const sagParticles = [];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(partGeo, redPartMat);
    sagDynamic.add(p);
    sagParticles.push({ mesh: p, phase: i / 14 });
  }

  sagDynamic.add(
    sagSkinShell,
    sagDorsalVein,
    sagDorsalArt,
    sagDorsalNrv,
    sagAlbTop,
    sagAlbBot,
    sagAlbTip,
    sagCav,
    sagCavBlood,
    sagCavArt,
    sagHelicinals,
    sagSpong,
    sagGlansHalf,
    sagUrethra,
    navFossa,
    sagPrepuceFold
  );

  // Clean Longitudinal Split Clinical Pins (generous horizontal spread -> ZERO overlaps!)
  addPinTo(sagittalGroup, 'Pubic Symphysis & Suspensory Ligament', [-1.42, 1.04, 0.16], [-1.24, 0.50, 0.04], '#64748b', 'pelvis');
  addPinTo(sagittalGroup, 'Dorsal NVB & Tunica Albuginea', [-0.36, 1.06, 0.18], [-0.14, 0.40, 0.06], '#2563eb', 'dorsal_nvb');
  addPinTo(sagittalGroup, 'Corpus Cavernosum & Helicinal Arteries', [1.34, 0.94, 0.20], [0.36, 0.18, 0.06], '#be123c', 'corpora_cavernosa');
  addPinTo(sagittalGroup, 'Glans, Navicular Fossa & Meatus', [1.46, -0.68, 0.22], [1.14, -0.02, 0.06], '#0369a1', 'urethra');
  addPinTo(sagittalGroup, 'Corpus Spongiosum & Spongy Urethra', [0.18, -0.88, 0.20], [0.12, -0.16, 0.06], '#0f766e', 'corpus_spongiosum');
  addPinTo(sagittalGroup, 'Bulbospongiosus & Ischiocavernosus', [-1.24, -0.86, 0.18], [-1.08, -0.32, 0.08], '#b91c1c', 'perineal_muscles');

  // =========================================================================
  // SYNCHRONIZATION & REAL-TIME HEMODYNAMIC MORPHING
  // =========================================================================
  function syncWholePrepuce() {
    if (wholePrepuceMesh) {
      wholePrepuceHolder.remove(wholePrepuceMesh);
      wholePrepuceMesh.geometry.dispose();
      wholePrepuceMesh = null;
    }
    const isIntact = state.anatomyMode === 'intact';
    wholeCuff.visible = !isIntact;
    wholeScar.visible = !isIntact;
    if (!isIntact) return;

    // Authentic physiological gliding curve matching clinical tumescence sequences:
    // 0%–40% Flaccid/Filling: foreskin remains comfortably over glans (0.0 -> 0.12)
    // 45%–75% Mid-Tumescence: glans smoothly emerges through preputial orifice (0.15 -> 0.68)
    // 80%–100% Full Rigidity: foreskin glides cleanly behind corona into soft corrugated folds (0.72 -> 0.94)!
    const t = state.tumescence;
    const glide =
      t < 0.40
        ? t * 0.25
        : THREE.MathUtils.clamp(0.10 + ((t - 0.40) / 0.60) * 0.84, 0.10, 0.94);
    const useCorr = glide > 0.56;
    const geo = createAnatomicalPrepuceGeometry({
      shaftRadius: useCorr ? 0.262 : 0.264,
      glansMaxRadius: 0.358,
      glansLength: 0.58,
      retraction: glide,
      apertureFactor: THREE.MathUtils.lerp(0.62, 1.0, Math.pow(t, 0.78)),
      corrugatedFolds: useCorr,
      ventralTent: useCorr ? 0.62 : 0.0,
      baseY: 0.14,
    });
    wholePrepuceMesh = new THREE.Mesh(geo, skinMat);
    tagTree(wholePrepuceMesh, 'Intact Double-Layered Prepuce (Physiologic Gliding Retraction on Expansion)', 'prepuce');
    wholePrepuceHolder.add(wholePrepuceMesh);
  }

  function syncHemodynamics() {
    const t = state.tumescence; // 0..1

    // 1. Whole 3D Specimen: Authentic Flaccid (-62° continuous hanging contour in front of scrotum) -> Horizontal (0°) -> Rigid (+36°)!
    const elevAngle = THREE.MathUtils.lerp(-1.08, 0.62, Math.pow(t, 0.90));
    wholePivot.rotation.z = elevAngle;
    // Authentic volumetric elongation (~1.75x length ratio & ~1.33x girth ratio from flaccid to rigid!)
    const lenScale = THREE.MathUtils.lerp(0.70, 1.22, Math.pow(t, 0.85));
    const girthScale = THREE.MathUtils.lerp(0.84, 1.12, Math.pow(t, 0.88));
    wholeFrame.scale.set(girthScale, lenScale, girthScale);
    // Subtle natural upward dorsal curve at higher tumescence (matching lateral clinical sequence!)
    wholeGlans.rotation.x = -Math.max(0, t - 0.55) * 0.20;
    wholeFren.visible = state.anatomyMode === 'circumcised' || t > 0.62;
    syncWholePrepuce();

    // Update ALL Whole-Model pin anchors dynamically so leader lines ALWAYS land directly on shaft, prepuce & glans!
    wholeGroup.updateMatrixWorld(true);
    const sWorld = new THREE.Vector3(0, -0.48, 0.22).applyMatrix4(wholeFrame.matrixWorld);
    const gWorld = new THREE.Vector3(0, -1.20, 0.08).applyMatrix4(wholeFrame.matrixWorld);
    const pWorld = new THREE.Vector3(0, -0.82, -0.18).applyMatrix4(wholeFrame.matrixWorld);
    wPinShaft.userData.anchorLocal.copy(sWorld);
    wPinGlans.userData.anchorLocal.copy(gWorld);
    wPinPrepuce.userData.anchorLocal.copy(pWorld);

    // 2. Transverse Cross-Section: Sinusoid Expansion + Crimson Blood Fill + Veno-Occlusive Emissary Vein Lock!
    const cavScale = THREE.MathUtils.lerp(0.89, 1.035, t);
    cavMeshes.forEach((c) => c.scale.set(cavScale, cavScale, 1.0));

    // Glossy crimson blood expands smoothly outward from central Cavernosal Artery!
    bloodFillMat.opacity = THREE.MathUtils.clamp(t * 0.92, 0, 0.88);
    const fillScale = THREE.MathUtils.lerp(0.22, 1.0, Math.pow(t, 0.65));
    bloodFillDiscs.forEach((d) => d.scale.set(0.95 * fillScale, 1.10 * fillScale, 1));

    // Cavernosal Arteries visibly dilate via NO/cGMP relaxation!
    const artDilate = THREE.MathUtils.lerp(0.75, 1.55, t);
    cavArteryMeshes.forEach((a) => a.scale.set(artDilate, 1.0, artDilate));

    // Subtunical Emissary Veins visibly compress flat against Tunica Albuginea (Veno-Occlusive Lock!)
    const veinCompress = THREE.MathUtils.lerp(1.0, 0.16, Math.pow(t, 1.25));
    emissaryVeins.forEach((v) => v.scale.set(1.25 - veinCompress * 0.25, 1.0, veinCompress));

    // 3. Longitudinal Split: Engorgement + Uncircumcised vs Circumcised Prepuce Fold
    const sagLen = THREE.MathUtils.lerp(0.88, 1.14, t);
    const sagHeight = THREE.MathUtils.lerp(0.94, 1.12, t);
    sagDynamic.scale.set(sagLen, sagHeight, 1.0);
    sagPrepuceFold.visible = state.anatomyMode === 'intact';
    if (state.anatomyMode === 'intact') {
      // Smoothly glides proximally back behind coronal groove as shaft expands
      sagPrepuceFold.position.x = -t * 0.24;
    }

    // 4. Glowing Active-Layer Highlight Ring (Axial View)
    const hl = state.highlightLayer;
    if (hl === 'none') {
      glowRingMat.opacity = 0;
    } else {
      glowRingMat.opacity = 0.88;
      if (hl === 'skin') {
        glowRing.position.set(0, 0, -0.25);
        glowRing.scale.set(1.08, 1.08, 1);
      } else if (hl === 'dartos') {
        glowRing.position.set(0, 0, 0.20);
        glowRing.scale.set(0.99, 0.99, 1);
      } else if (hl === 'bucks') {
        glowRing.position.set(0, 0, 0.60);
        glowRing.scale.set(0.90, 0.90, 1);
      } else if (hl === 'albuginea') {
        glowRing.position.set(0.37, 0.14, 0.91);
        glowRing.scale.set(0.41, 0.46, 1);
      } else if (hl === 'cavernosa') {
        glowRing.position.set(-0.37, 0.14, 0.91);
        glowRing.scale.set(0.36, 0.41, 1);
      } else if (hl === 'spongiosum') {
        glowRing.position.set(0, -0.44, 0.91);
        glowRing.scale.set(0.32, 0.32, 1);
      }
    }
  }

  function syncViewMode() {
    const v = state.viewMode;
    wholeGroup.visible = v === 'whole';
    axialGroup.visible = v === 'axial';
    sagittalGroup.visible = v === 'sagittal';

    wholeGroup.traverse((c) => { if (c.userData?.isPinLabel) c.userData.forceHidden = v !== 'whole'; });
    axialGroup.traverse((c) => { if (c.userData?.isPinLabel) c.userData.forceHidden = v !== 'axial'; });
    sagittalGroup.traverse((c) => { if (c.userData?.isPinLabel) c.userData.forceHidden = v !== 'sagittal'; });
  }

  syncHemodynamics();
  syncViewMode();

  return {
    root,
    state,
    defaultCamera: { pos: [0.95, 0.45, 4.05], target: [0.02, 0.0, 0.24] },
    presets: {
      axial_front: { pos: [0.0, 0.08, 3.95], target: [0.0, 0.0, 0.35] },
      axial_peel: { pos: [1.55, 0.68, 3.45], target: [0.0, 0.02, 0.08] },
      whole_side: { pos: [0.32, 0.32, 4.55], target: [0.14, 0.04, 0.0] },
      sagittal_split: { pos: [0.10, 0.10, 5.75], target: [0.08, 0.0, 0.0] },
    },
    setViewMode(m) {
      state.viewMode = m === 'whole' || m === 'sagittal' ? m : 'axial';
      syncViewMode();
    },
    setAnatomyMode(m) {
      state.anatomyMode = m === 'circumcised' ? 'circumcised' : 'intact';
      syncHemodynamics();
    },
    setTumescence(val) {
      state.tumescence = THREE.MathUtils.clamp(Number(val) || 0, 0, 1);
      syncHemodynamics();
    },
    setPlaying(val) {
      state.playing = Boolean(val);
    },
    setHighlightLayer(layerKey) {
      state.highlightLayer = layerKey || 'none';
      syncHemodynamics();
    },
    update(dt, elapsed, onHemodynamicsTick) {
      if (state.playing) {
        const next = state.tumescence + dt * 0.28 * state.playDir;
        if (next >= 1.0) {
          state.tumescence = 1.0;
          state.playDir = -1;
        } else if (next <= 0.0) {
          state.tumescence = 0.0;
          state.playDir = 1;
        } else {
          state.tumescence = next;
        }
        syncHemodynamics();
        onHemodynamicsTick?.(state.tumescence);
      }

      // Animate 3D Blood-Flow Particles in Axial & Longitudinal Views!
      const t = state.tumescence;
      if (axialGroup.visible) {
        const artSpeed = 0.28 + t * 1.15;
        const veinSpeed = Math.max(0.02, (1.0 - t * 0.94) * 0.72);
        axialParticles.forEach((p) => {
          if (p.type === 'arterial') {
            p.phase = (p.phase + dt * artSpeed) % 1;
            const r = 0.03 + p.phase * (0.27 * (0.55 + t * 0.45));
            p.mesh.position.set(p.side * 0.37 + Math.cos(p.ang) * r, 0.14 + Math.sin(p.ang) * r * 1.1, 0.88);
            p.mesh.scale.setScalar(0.65 + t * 0.65);
          } else {
            p.phase = (p.phase + dt * veinSpeed) % 1;
            // Trace from subtunical emissary rim -> Deep Dorsal Vein (slows & shrinks to near-stop under Veno-Occlusive Lock!)
            const a = THREE.MathUtils.lerp(p.side > 0 ? 0.35 : Math.PI - 0.35, Math.PI * 0.5, p.phase);
            p.mesh.position.set(p.side * 0.37 * (1 - p.phase) + Math.cos(a) * 0.34 * (1 - p.phase * 0.8), 0.18 + p.phase * 0.40, 0.88);
            p.mesh.scale.setScalar(Math.max(0.25, 1.0 - t * 0.72));
          }
        });
      }

      if (sagittalGroup.visible) {
        const sSpeed = 0.25 + t * 1.05;
        sagParticles.forEach((p) => {
          p.phase = (p.phase + dt * sSpeed) % 1;
          const px = 0.02 + p.phase * 1.66;
          const py = 0.13 + Math.sin(p.phase * Math.PI * 8) * (0.015 + t * 0.045);
          p.mesh.position.set(px, py, 0.028);
          p.mesh.scale.setScalar(0.65 + t * 0.55);
        });
      }
    },
  };
}
