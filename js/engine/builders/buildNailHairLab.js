import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

/**
 * Helper: Build a curved arched 3D Nail Plate / Nail Bed / Matrix sheet (transverse arch like real human nails!)
 */
function buildArchedSlabGeometry(width, length, thickness, archHeight, segX = 24, segZ = 18) {
  const geo = new THREE.BoxGeometry(width, thickness, length, segX, 2, segZ);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5); // -1..1 across width
    const nz = z / (length * 0.5); // -1..1 along length
    // Transverse nail arch (curved C-shape across width) + gentle longitudinal dome
    const archY = (1 - nx * nx) * archHeight - nz * nz * (archHeight * 0.18);
    // Taper corners softly into realistic rounded nail contour!
    const cornerT = Math.max(0, Math.abs(nz) - 0.55) / 0.45;
    const widthScale = 1 - cornerT * cornerT * 0.24;
    pos.setXYZ(i, x * widthScale, y + archY, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clinical 3D Integumentary Appendages Lab:
 *  - VIEW 1 ('nail_3d'): Realistic 3D Fingernail & Toenail Anatomy (7-Layer Exploded/Assembled Cutaway +
 *    Surface Landmarks / 5-Toe Foot Showcase!)
 *  - VIEW 2 ('hair_3d'): Realistic 3D Human Hair Follicle Cutaway + Telescoping Hair Shaft Microstructure
 *    (Cuticle Scales -> Cortex -> Macrofibril -> Microfibril -> Protofibril -> α-Helix Keratin + Concentric Root Cross-Section!)
 */
export function buildNailHairLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'NailHairLabRoot';

  const state = {
    subMode: 'nail_3d', // 'nail_3d' | 'hair_3d'
    nailDigit: 'hand', // 'hand' | 'foot'
    nailExploded: true,
    hairDamaged: false,
    hairGoosebumps: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // VIEW 1: 💅 REALISTIC 3D FINGERNAIL & TOENAIL ANATOMY (HAND & FOOT!)
  // =========================================================================
  const nailGroup = new THREE.Group();
  root.add(nailGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6ac8f,
    roughness: 0.72,
    clearcoat: 0.0,
    sheen: 0.3,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffdac6),
  });
  const nailPlateMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbe5e3,
    roughness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.86,
  });
  const freeEdgeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8f4ec,
    roughness: 0.22,
    clearcoat: 0.7,
  });
  const lunulaMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdf7f5,
    roughness: 0.25,
    transparent: true,
    opacity: 0.92,
  });

  // --- LEFT ZONE (X = -1.18): 7-LAYER EXPLODED / ASSEMBLED NAIL HISTOLOGY CUTAWAY ---
  const nailExplodeRoot = new THREE.Group();
  nailExplodeRoot.position.set(-1.18, -0.05, 0);
  nailExplodeRoot.rotation.set(0.28, 0.36, 0);
  nailGroup.add(nailExplodeRoot);

  const nailLayers = []; // { obj, assembledY, explodedY }
  const regLayer = (obj, assembledY, explodedY) => {
    obj.position.y = state.nailExploded ? explodedY : assembledY;
    nailExplodeRoot.add(obj);
    nailLayers.push({ obj, assembledY, explodedY });
    return obj;
  };

  // Layer 1 (Top): Curved Translucent Keratin Nail Plate + Crescent Lunula + White Free Edge
  const plateGroup = new THREE.Group();
  const plateMesh = new THREE.Mesh(buildArchedSlabGeometry(0.92, 1.18, 0.048, 0.16), nailPlateMat);
  plateMesh.userData.anatomyLabel = 'Nail Plate (Hard α-Keratin Shield — Dead Compacted Onychocytes; Zero Nerves!)';
  const plateFreeEdge = new THREE.Mesh(buildArchedSlabGeometry(0.86, 0.22, 0.046, 0.145), freeEdgeMat);
  plateFreeEdge.position.set(0, -0.015, 0.56);
  plateFreeEdge.userData.anatomyLabel = 'Free Edge (Distal Keratin Rim Detached From Nail Bed; Hyponychium Seals Beneath!)';
  const plateLunula = new THREE.Mesh(
    new THREE.CircleGeometry(0.26, 24, 0, Math.PI),
    lunulaMat
  );
  plateLunula.rotation.x = -Math.PI / 2;
  plateLunula.position.set(0, 0.175, -0.34);
  plateLunula.userData.anatomyLabel = 'Lunula (Pale Half-Moon — Visible Distal Edge of the Nail Matrix!)';
  plateGroup.add(plateMesh, plateFreeEdge, plateLunula);
  regLayer(plateGroup, 0.44, 0.96);

  // Layer 2: Vascular Pink Nail Bed (rich longitudinal capillary ridges giving nails their pink color!)
  const nailBed = new THREE.Mesh(
    buildArchedSlabGeometry(0.90, 1.08, 0.055, 0.15),
    new THREE.MeshPhysicalMaterial({ color: 0xe15c74, roughness: 0.42, clearcoat: 0.22 })
  );
  nailBed.userData.anatomyLabel = 'Nail Bed (Vascular Epithelium Anchoring Nail Plate — Capillary Refill Check <2s!)';
  regLayer(nailBed, 0.37, 0.66);

  // Layer 3: Proximal Nail Matrix (Germline Root Growing ~3mm/mo Hand · ~1mm/mo Foot!)
  const nailMatrix = new THREE.Mesh(
    buildArchedSlabGeometry(0.88, 0.98, 0.072, 0.13),
    new THREE.MeshPhysicalMaterial({ color: 0xf08c99, roughness: 0.46, clearcoat: 0.14 })
  );
  nailMatrix.userData.anatomyLabel = 'Nail Matrix (Stem-Cell Growth Root — Damage Here Causes Permanent Nail Ridges!)';
  regLayer(nailMatrix, 0.30, 0.38);

  // Layer 4: Epidermis & Dermis Sheets
  const epiDermGroup = new THREE.Group();
  const epiSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.052, 1.08, 12, 1, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xd97368, roughness: 0.52 })
  );
  epiSheet.position.y = 0.04;
  const dermSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.092, 1.08, 12, 1, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xf4a89e, roughness: 0.56 })
  );
  dermSheet.position.y = -0.03;
  epiSheet.userData.anatomyLabel = 'Epidermis & Dermis (Collagenous Anchor Tying Nail Bed Directly to Distal Phalanx Periosteum!)';
  epiDermGroup.add(epiSheet, dermSheet);
  regLayer(epiDermGroup, 0.20, 0.08);

  // Layer 5: Branching Red Digital Capillary Bed & Golden Sensory Digital Nerves!
  const vascNerveGroup = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32 });
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.28, roughness: 0.3 });
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.13;
    const cCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, -0.02, -0.46),
      new THREE.Vector3(x + Math.sin(i) * 0.06, 0.04, -0.10),
      new THREE.Vector3(x - Math.cos(i) * 0.05, -0.01, 0.25),
      new THREE.Vector3(x * 0.8, 0.02, 0.46),
    ]);
    vascNerveGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 16, 0.010, 6, false), i % 2 === 0 ? capMat : nerveMat));
  }
  // Cross-anastomosis arcades
  [-0.25, 0.05, 0.30].forEach((zv, idx) => {
    const cross = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.42, 0.01, zv),
      new THREE.Vector3(0, 0.04, zv + 0.05),
      new THREE.Vector3(0.42, 0.0, zv),
    ]);
    vascNerveGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cross, 14, 0.0085, 6, false), idx === 1 ? nerveMat : capMat));
  });
  vascNerveGroup.userData.anatomyLabel = 'Digital Blood Vessels (Glomus Bodies) & Sensory Nerves (Dense Touch Receptors!)';
  regLayer(vascNerveGroup, 0.12, -0.16);

  // Layer 6 (Bottom): Cutaway Distal Phalanx Bone (Cortical + Spongy Trabecular Core) Cradled in Fingertip/Toe Pulp!
  const bonePulpGroup = new THREE.Group();
  // Smooth rounded fingertip/toe pulp cradle beneath the Distal Phalanx Bone (no pie-slice gap!)
  const pulpMat = new THREE.MeshPhysicalMaterial({ color: 0xd98778, roughness: 0.58 });
  const pulpBase = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.58, 1.14, 28), pulpMat);
  pulpBase.rotation.x = Math.PI / 2;
  pulpBase.scale.set(1.0, 0.58, 1.0);
  pulpBase.position.set(0, -0.08, 0);
  pulpBase.userData.anatomyLabel = 'Fingertip / Toe Pulp Tissue (Fibrous Fat Pads Cushioning Distal Phalanx!)';

  // Ivory Distal Phalanx Bone with porous trabecular marrow front face!
  const boneMat = new THREE.MeshPhysicalMaterial({ color: 0xefe5ce, roughness: 0.48 });
  const phalanx = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 1.02), boneMat);
  phalanx.position.set(0, 0.04, 0);
  phalanx.userData.anatomyLabel = 'Distal Phalanx Bone (Directly Underlies Nail Bed — Crush Injuries Cause Subungual Hematoma!)';
  // Subtle porous trabecular dots on anterior cutaway bone face!
  const poreMat = new THREE.MeshStandardMaterial({ color: 0x9c8b70, roughness: 0.7 });
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const pore = new THREE.Mesh(new THREE.CircleGeometry(0.022, 8), poreMat);
      pore.position.set(-0.28 + c * 0.08 + (r % 2 ? 0.03 : 0), -0.06 + r * 0.065, 0.514);
      bonePulpGroup.add(pore);
    }
  }
  bonePulpGroup.add(pulpBase, phalanx);
  regLayer(bonePulpGroup, -0.14, -0.58);

  // --- RIGHT ZONE (X = +1.22): REALISTIC DORSAL SURFACE NAIL SHOWCASE (HAND FINGER vs. 5-TOE FOOT ROW!) ---
  const handSurfaceGroup = new THREE.Group();
  handSurfaceGroup.position.set(1.22, -0.08, 0.08);
  handSurfaceGroup.rotation.set(0.88, -0.18, -0.10); // Clear dorsal view showing full glossy Fingernail Plate!
  nailGroup.add(handSurfaceGroup);

  const fingerBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.12, 14, 28), skinMat);
  fingerBody.rotation.x = Math.PI / 2;
  fingerBody.scale.set(1.0, 0.72, 1.0);
  fingerBody.userData.anatomyLabel = 'Distal Phalanx / Finger (Proximal & Lateral Nail Folds Frame the Nail Plate!)';
  handSurfaceGroup.add(fingerBody);

  [-0.58, -0.46].forEach((kz) => {
    const crease = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.011, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc2856a, roughness: 0.72 }));
    crease.position.set(0, 0.06, kz);
    handSurfaceGroup.add(crease);
  });

  // Glossy Pink-Translucent Fingernail Plate sitting proudly & visibly on top of dorsal finger surface!
  const surfNailMat = new THREE.MeshPhysicalMaterial({ color: 0xf6b8be, roughness: 0.14, clearcoat: 0.92, clearcoatRoughness: 0.1 });
  const surfNail = new THREE.Mesh(buildArchedSlabGeometry(0.60, 0.78, 0.044, 0.10), surfNailMat);
  surfNail.position.set(0, 0.285, 0.20);
  surfNail.userData.anatomyLabel = 'Fingernail Plate (Grows ~3 mm/month; Complete Regrowth Takes ~6 Months!)';
  const surfFree = new THREE.Mesh(buildArchedSlabGeometry(0.57, 0.18, 0.040, 0.095), freeEdgeMat);
  surfFree.position.set(0, 0.278, 0.62);
  const surfLunula = new THREE.Mesh(new THREE.CircleGeometry(0.18, 22, 0, Math.PI), lunulaMat);
  surfLunula.rotation.x = -Math.PI / 2;
  surfLunula.position.set(0, 0.405, -0.05);
  const cuticleRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.028, 8, 22, Math.PI),
    new THREE.MeshPhysicalMaterial({ color: 0xd99b82, roughness: 0.62 })
  );
  cuticleRim.rotation.x = -Math.PI / 2;
  cuticleRim.position.set(0, 0.325, -0.18);
  cuticleRim.userData.anatomyLabel = 'Eponychium / Cuticle (Waterproof Seal Protecting Nail Matrix From Paronychia Infection!)';
  handSurfaceGroup.add(surfNail, surfFree, surfLunula, cuticleRim);

  // Realistic 5-TOE FOOT SHOWCASE (ALL 5 Toes Clearly Visible With Glossy Pink & White Toenails!)
  const footSurfaceGroup = new THREE.Group();
  footSurfaceGroup.position.set(1.22, -0.06, 0.08);
  footSurfaceGroup.rotation.set(0.95, -0.15, 0.06); // Crisp dorsal top-down view showing ALL 5 Toes!
  footSurfaceGroup.visible = false;
  nailGroup.add(footSurfaceGroup);

  const forefootPad = new THREE.Mesh(new THREE.SphereGeometry(0.90, 26, 18), skinMat);
  forefootPad.scale.set(1.18, 0.40, 0.88);
  forefootPad.position.set(0.06, -0.04, -0.52);
  footSurfaceGroup.add(forefootPad);

  const toeSpecs = [
    { x: -0.58, z: 0.16, r: 0.25, len: 0.42, nw: 0.40, nl: 0.36, name: 'Great Toe (Hallux) Toenail — Widest Plate; #1 Site of Ingrown Toenail (Onychocryptosis)!' },
    { x: -0.16, z: 0.18, r: 0.145, len: 0.36, nw: 0.22, nl: 0.22, name: '2nd Toe Nail (Grows ~1 mm/month — 3× Slower Than Fingernails!)' },
    { x: 0.16, z: 0.12, r: 0.135, len: 0.32, nw: 0.20, nl: 0.19, name: '3rd Toe Nail (Hard Keratin Shield Protecting Distal Toe Phalanx)' },
    { x: 0.44, z: 0.03, r: 0.12, len: 0.26, nw: 0.17, nl: 0.16, name: '4th Toe Nail' },
    { x: 0.68, z: -0.08, r: 0.105, len: 0.22, nw: 0.15, nl: 0.14, name: '5th (Little) Toe Nail' },
  ];
  toeSpecs.forEach((t) => {
    const tg = new THREE.Group();
    tg.position.set(t.x, 0, t.z);
    const toeMesh = new THREE.Mesh(new THREE.CapsuleGeometry(t.r, t.len, 10, 20), skinMat);
    toeMesh.rotation.x = Math.PI / 2;
    toeMesh.scale.set(1.0, 0.72, 1.0);
    toeMesh.userData.anatomyLabel = t.name;

    const tn = new THREE.Mesh(buildArchedSlabGeometry(t.nw, t.nl, 0.032, t.r * 0.24), surfNailMat);
    tn.position.set(0, t.r * 0.68, t.len * 0.22);
    tn.userData.anatomyLabel = t.name;

    const tf = new THREE.Mesh(buildArchedSlabGeometry(t.nw * 0.96, t.nl * 0.28, 0.030, t.r * 0.22), freeEdgeMat);
    tf.position.set(0, t.r * 0.66, t.len * 0.22 + t.nl * 0.54);

    tg.add(toeMesh, tn, tf);
    footSurfaceGroup.add(tg);
  });

  addPin(nailGroup, 'Nail Plate · Lunula · Free Edge (Hard α-Keratin)', [-1.22, 1.24, 0.18], '#ec4899', 'Hard α-keratin plate resting on the vascular Nail Bed! Pale crescent Lunula marks the distal edge of the Nail Matrix; Hyponychium seals under the Free Edge.');
  addPin(nailGroup, 'Nail Matrix · Dermis · Digital Vessels & Nerves', [-1.96, 0.12, 0.18], '#ef4444', 'Nail Matrix stem cells divide continuously (~3 mm/mo fingernails, ~1 mm/mo toenails). Dense digital capillaries allow bedside Capillary Refill (<2s) & pulse oximetry!');
  addPin(nailGroup, 'Distal Phalanx Bone (Trabecular Core) & Pulp', [-1.22, -1.04, 0.18], '#d97706', 'Nail bed adheres directly to the Distal Phalanx periosteum! Look for Finger Clubbing (loss of Lovibond angle) in chronic hypoxia/lung disease & Koilonychia in Iron Deficiency!');
  addPin(nailGroup, 'Surface Landmarks: Cuticle · Lateral Folds · 5 Toes', [1.26, 0.96, 0.18], '#0284c7', 'Toggle Hand Fingernail vs. 5-Toe Foot below! Proximal Cuticle (Eponychium) prevents bacterial Paronychia; tight shoes push Lateral Nail Folds into the Great Toe (Ingrown Toenail)!');

  // =========================================================================
  // VIEW 2: 💇 REALISTIC 3D HUMAN HAIR FOLLICLE & TELESCOPING KERATIN MICROSTRUCTURE!
  // =========================================================================
  const hairGroup = new THREE.Group();
  hairGroup.visible = false;
  root.add(hairGroup);

  // --- LEFT ZONE (X = -1.25): LONGITUDINAL SKIN & HAIR FOLLICLE CUTAWAY (Matching Image 5!) ---
  const follicleRoot = new THREE.Group();
  follicleRoot.position.set(-1.25, -0.04, 0);
  hairGroup.add(follicleRoot);

  // Sculpted Translucent Epidermis & Pink Dermis Skin Block
  const epiBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.22, 0.52),
    new THREE.MeshPhysicalMaterial({ color: 0xe69f88, roughness: 0.55, transparent: true, opacity: 0.72 })
  );
  epiBlock.position.set(0, 0.44, -0.08);
  epiBlock.userData.anatomyLabel = 'Epidermis (Stratified Squamous Epithelium Invaginating Down to Form Hair Follicle!)';
  const dermBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 1.38, 0.52),
    new THREE.MeshPhysicalMaterial({ color: 0xfad2cf, roughness: 0.62, transparent: true, opacity: 0.48, depthWrite: false })
  );
  dermBlock.position.set(0, -0.36, -0.08);
  dermBlock.userData.anatomyLabel = 'Dermis (Houses Hair Bulb, Sebaceous Oil Gland, Arrector Pili & Capillaries!)';
  follicleRoot.add(epiBlock, dermBlock);

  // Pivot for tilting Hair Shaft & Follicle slightly upright when Arrector Pili contracts!
  const hairAxisPivot = new THREE.Group();
  hairAxisPivot.position.set(-0.22, -0.78, 0.04);
  hairAxisPivot.rotation.z = -0.32;
  follicleRoot.add(hairAxisPivot);

  // Outer Follicle Sheath & Bulb
  const folSheathMat = new THREE.MeshPhysicalMaterial({ color: 0x7c2d12, roughness: 0.42, transparent: true, opacity: 0.68 });
  const follicleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.32, 20), folSheathMat);
  follicleTube.position.y = 0.66;
  follicleTube.userData.anatomyLabel = 'Hair Follicle & Hair Bulb (Anagen Growth · Catagen Transition · Telogen Resting Cycle!)';
  const hairBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 16), folSheathMat);
  hairBulb.scale.set(1.0, 1.18, 0.85);
  hairBulb.position.y = 0.02;
  hairAxisPivot.add(follicleTube, hairBulb);

  // Vascular Dermal Hair Papilla nestled inside the base of the Hair Bulb (Red Arteriole + Blue Venule!)
  const papilla = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.35, roughness: 0.36 })
  );
  papilla.scale.set(0.85, 1.25, 0.85);
  papilla.position.set(0, -0.06, 0.04);
  papilla.userData.anatomyLabel = 'Dermal Hair Papilla (Capillary Loop Nourishing Hair Matrix Stem Cells!)';
  const papArt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.08, -0.30, 0.04), new THREE.Vector3(-0.03, -0.04, 0.06)]), 12, 0.016, 8, false), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
  const papVein = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, -0.30, 0.04), new THREE.Vector3(0.03, -0.04, 0.06)]), 12, 0.016, 8, false), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
  hairAxisPivot.add(papilla, papArt, papVein);

  // Sleek Curved Glossy Hair Shaft emerging diagonally from Bulb -> Out Above Epidermis!
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.02),
    new THREE.Vector3(0, 0.72, 0.02),
    new THREE.Vector3(0.02, 1.38, 0.02),
    new THREE.Vector3(0.18, 1.88, 0.02),
    new THREE.Vector3(0.48, 2.16, 0.02),
  ]);
  const hairShaftMat = new THREE.MeshPhysicalMaterial({ color: 0x5c3317, roughness: 0.24, clearcoat: 0.55 });
  const shaftMesh = new THREE.Mesh(new THREE.TubeGeometry(shaftCurve, 34, 0.062, 14, false), hairShaftMat);
  shaftMesh.userData.anatomyLabel = 'Hair Shaft (Keratinized Dead Fiber Containing Melanin Pigment: Eumelanin & Pheomelanin!)';
  // Golden Medulla core softly visible inside follicle root
  const medullaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.035, 1.24, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45 }));
  medullaCore.position.set(0, 0.65, 0.05);
  hairAxisPivot.add(shaftMesh, medullaCore);

  // Lobulated Golden Sebaceous Oil Gland + Animated Sebum Drops
  const sebGroup = new THREE.Group();
  sebGroup.position.set(0.24, 0.94, 0.06);
  const sebMat = new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, emissive: 0x92400e, emissiveIntensity: 0.2, roughness: 0.42 });
  [[0, 0, 0, 0.11], [0.10, 0.08, 0.02, 0.095], [0.12, -0.06, -0.02, 0.088], [0.02, -0.10, 0.02, 0.075]].forEach(([sx, sy, sz, sr]) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(sr, 12, 10), sebMat);
    l.position.set(sx, sy, sz);
    l.userData.anatomyLabel = 'Sebaceous Gland (Holocrine Secretion of Sebum Lubricates Hair & Skin — Blocked in Acne!)';
    sebGroup.add(l);
  });
  hairAxisPivot.add(sebGroup);

  // Striated Reddish Arrector Pili Smooth Muscle pulling Follicle toward Epidermis!
  const arrectorPili = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.044, 0.56, 6, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xcf4f5c, roughness: 0.46 })
  );
  arrectorPili.position.set(0.32, 0.02, 0.06);
  arrectorPili.rotation.z = -0.68;
  arrectorPili.userData.anatomyLabel = 'Arrector Pili Smooth Muscle (Sympathetic Contraction Lifts Hair Upright = Goosebumps!)';
  follicleRoot.add(arrectorPili);

  // --- RIGHT ZONE (X = +1.18): TELESCOPING HAIR SHAFT MICROSTRUCTURE (Image 6!) + CONCENTRIC ROOT (Image 4!) ---
  const microHairRoot = new THREE.Group();
  microHairRoot.position.set(1.12, 0.36, 0.06);
  hairGroup.add(microHairRoot);

  // 1. Outer Hair Shaft Cylinder wrapped in 32 Shingled Overlapping Cuticle Scales (Healthy Flat vs. Damaged Lifted!)
  const outerShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.88, 28),
    new THREE.MeshPhysicalMaterial({ color: 0x784826, roughness: 0.35, clearcoat: 0.42 })
  );
  outerShaft.rotation.z = Math.PI / 2;
  outerShaft.position.set(0.46, 0, 0);
  outerShaft.userData.anatomyLabel = 'Cuticle (Epicuticle · Exocuticle · Endocuticle — Overlapping Protective Keratin Scales!)';
  microHairRoot.add(outerShaft);

  const cuticleScales = [];
  const scaleMat = new THREE.MeshPhysicalMaterial({ color: 0x8f5b34, roughness: 0.32, clearcoat: 0.48, side: THREE.DoubleSide });
  for (let ring = 0; ring < 4; ring++) {
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + ring * 0.4;
      const scPiv = new THREE.Group();
      scPiv.position.set(0.14 + ring * 0.21, Math.cos(a) * 0.365, Math.sin(a) * 0.365);
      scPiv.rotation.x = a;
      const tile = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.24), scaleMat);
      tile.position.x = -0.07;
      scPiv.add(tile);
      microHairRoot.add(scPiv);
      cuticleScales.push(scPiv);
    }
  }

  // 2. Telescoping Concentric Cortex -> Macrofibril -> Microfibril -> Protofibril -> α-Helix Keratin Coil!
  const cortexCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.36, 26),
    new THREE.MeshPhysicalMaterial({ color: 0xe6c387, roughness: 0.44 })
  );
  cortexCyl.rotation.z = Math.PI / 2;
  cortexCyl.position.set(-0.08, 0, 0);
  cortexCyl.userData.anatomyLabel = 'Cortex (80–90% of Hair Mass — Holds Melanin Pigment & Disulfide Bonds for Strength!)';

  const macroFib = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.34, 20),
    new THREE.MeshPhysicalMaterial({ color: 0xd9a962, roughness: 0.4 })
  );
  macroFib.rotation.z = Math.PI / 2;
  macroFib.position.set(-0.36, 0, 0);
  macroFib.userData.anatomyLabel = 'Macrofibril (Dense Cable of Keratin Microfibrils Giving Hair Elasticity!)';

  const microFib = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, 0.28, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xc28a42, roughness: 0.38 })
  );
  microFib.rotation.z = Math.PI / 2;
  microFib.position.set(-0.62, 0, 0);
  microFib.userData.anatomyLabel = 'Microfibril (Ordered Bundle of Keratin Protofibrils!)';

  const protoFib = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.22, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xa66f2c, roughness: 0.35 })
  );
  protoFib.rotation.z = Math.PI / 2;
  protoFib.position.set(-0.82, 0, 0);
  protoFib.userData.anatomyLabel = 'Protofibril (Twisted Coiled-Coil Keratin Filaments!)';

  // Golden 3D α-Helix Keratin Protein Spiral emerging out the left tip (matching Image 6!)
  const helixPts = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    const ang = t * Math.PI * 6;
    helixPts.push(new THREE.Vector3(-0.92 - t * 0.36, Math.cos(ang) * 0.072, Math.sin(ang) * 0.072));
  }
  const alphaHelix = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 48, 0.016, 8, false),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xa16207, emissiveIntensity: 0.32, metalness: 0.35, roughness: 0.22 })
  );
  alphaHelix.userData.anatomyLabel = 'α-Helix Keratin Protein (Spiral Polypeptide Stabilized by Disulfide S–S & Hydrogen Bonds!)';
  microHairRoot.add(cortexCyl, macroFib, microFib, protoFib, alphaHelix);

  // 3. Concentric Hair Root Cross-Section Medallion Below (Matching Image 4: Medulla -> Cortex -> Cuticle -> IRS -> ERS!)
  const crossGroup = new THREE.Group();
  crossGroup.position.set(1.18, -0.62, 0.08);
  hairGroup.add(crossGroup);
  const ringSpecs = [
    [0.36, 0xf2c99d, 'Dermal Root Sheath (Connective Tissue Sleeve)'],
    [0.31, 0xf9a8d4, 'External Root Sheath (Continuous With Epidermis)'],
    [0.25, 0xfb923c, 'Internal Root Sheath (Guides Growing Hair Shaft)'],
    [0.19, 0x60a5fa, 'Hair Cuticle Layer (Single Cell Protective Ring)'],
    [0.15, 0xf472b6, 'Hair Cortex (Keratinized Pigment Layer)'],
    [0.075, 0xfef08a, 'Hair Medulla (Central Soft Core of Terminal Hairs)'],
  ];
  ringSpecs.forEach(([r, col, lbl], idx) => {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, 0.05 + idx * 0.012, 28),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.4 })
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.z = idx * 0.008;
    disc.userData.anatomyLabel = lbl;
    crossGroup.add(disc);
  });

  addPin(hairGroup, 'Hair Shaft · Sebaceous Gland · Arrector Pili', [-1.25, 1.18, 0.18], '#b45309', 'Hair grows from the Hair Bulb nourished by the vascular Dermal Papilla. Sebaceous glands secrete oily Sebum; Arrector Pili lifts hair upright for goosebumps!');
  addPin(hairGroup, 'Hair Bulb & Vascular Dermal Hair Papilla', [-1.25, -1.04, 0.18], '#e11d48', 'Dermal Papilla capillaries deliver nutrients & growth signals (Androgen DHT miniaturizes scalp follicles in Male Pattern Baldness — treated with Finasteride/Minoxidil!).');
  addPin(hairGroup, 'Telescoping Keratin: Cuticle → Cortex → Macro/Microfibril → α-Helix', [1.14, 1.06, 0.18], '#d97706', 'Overlapping Cuticle tiles shield the Melanin-rich Cortex (80–90% mass) made of Macrofibrils → Microfibrils → Protofibrils → spiraling α-Helix keratin coils! Toggle Heat Damage below!');
  addPin(hairGroup, 'Hair Root Cross-Section (Medulla · Cortex · Cuticle · Root Sheaths)', [1.18, -1.08, 0.18], '#ec4899', 'From center outward: Yellow Medulla → Pink Cortex → Blue Cuticle → Orange Internal Root Sheath → Pink External Root Sheath → Outer Dermal Sheath!');

  const applySubMode = () => {
    nailGroup.visible = state.subMode === 'nail_3d';
    hairGroup.visible = state.subMode === 'hair_3d';
    handSurfaceGroup.visible = state.nailDigit === 'hand';
    footSurfaceGroup.visible = state.nailDigit === 'foot';
    // Adjust exploded plate width slightly wider when Foot / Hallux mode is active!
    nailExplodeRoot.scale.set(state.nailDigit === 'foot' ? 1.18 : 1.0, 1.0, state.nailDigit === 'foot' ? 0.88 : 1.0);
  };
  applySubMode();

  const setParams = (params) => {
    if (typeof params.subMode === 'string') state.subMode = params.subMode;
    if (typeof params.nailDigit === 'string') state.nailDigit = params.nailDigit;
    if (typeof params.nailExploded === 'boolean') state.nailExploded = params.nailExploded;
    if (typeof params.hairDamaged === 'boolean') state.hairDamaged = params.hairDamaged;
    if (typeof params.hairGoosebumps === 'boolean') state.hairGoosebumps = params.hairGoosebumps;
    applySubMode();
  };

  const update = (time, dt) => {
    if (nailGroup.visible) {
      // Smooth spring animation between Exploded 7-Layer view & Assembled Digit!
      nailLayers.forEach((l) => {
        const tgt = state.nailExploded ? l.explodedY : l.assembledY;
        l.obj.position.y = THREE.MathUtils.lerp(l.obj.position.y, tgt, Math.min(1, dt * 7));
      });
    }

    if (hairGroup.visible) {
      // Smoothly lift hair shaft upright when Arrector Pili contracts (Goosebumps!)
      const tgtTilt = state.hairGoosebumps ? -0.06 : -0.34;
      hairAxisPivot.rotation.z = THREE.MathUtils.lerp(hairAxisPivot.rotation.z, tgtTilt, Math.min(1, dt * 7));
      arrectorPili.scale.set(state.hairGoosebumps ? 1.25 : 1.0, state.hairGoosebumps ? 0.78 : 1.0, 1.0);

      // Gently spin the α-Helix keratin protein spiral!
      alphaHelix.rotation.x = time * 1.4;

      // Lift/flare Cuticle Scales when Heat/Bleach Damage is simulated (vs. smooth flat healthy scales!)
      const tgtFlare = state.hairDamaged ? 0.34 : 0.03;
      cuticleScales.forEach((sc, idx) => {
        const wobble = state.hairDamaged ? Math.sin(time * 3 + idx) * 0.04 : 0;
        sc.children[0].rotation.z = THREE.MathUtils.lerp(sc.children[0].rotation.z, tgtFlare + wobble, Math.min(1, dt * 6));
      });
    }
  };

  const getCameraForSubMode = () => ({ pos: [0.06, 0.08, 6.25], target: [0.06, 0.02, 0] });

  const getTelemetry = () => {
    if (state.subMode === 'nail_3d') {
      return {
        statusLabel:
          state.nailDigit === 'foot'
            ? '🦶 Toenails (Hallux + 5 Toes · ~1 mm/mo Growth · Hard α-Keratin)'
            : '✋ Fingernail (~3 mm/mo Growth · Capillary Refill <2s)',
      };
    }
    return {
      statusLabel: state.hairDamaged
        ? '⚡ Cuticle Scales Lifted (Heat/Bleach Damage — Cortex Exposed!)'
        : state.hairGoosebumps
        ? '🥶 Arrector Pili Contracted — Hair Lifted Upright!'
        : '💇 Healthy Flat Cuticle · Cortex (Melanin) · α-Helix Keratin',
    };
  };

  return {
    root,
    update,
    setParams,
    getCameraForSubMode,
    getTelemetry,
    defaultCamera: { pos: [0.06, 0.08, 6.25], target: [0.06, 0.02, 0] },
  };
}
