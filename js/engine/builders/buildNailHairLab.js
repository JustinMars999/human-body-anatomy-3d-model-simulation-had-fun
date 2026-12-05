import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadZAnatomyBody, buildZAnatomySubset } from '../zAnatomyLoader.js';

const REAL_HAND_RX =
  /^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum)|metacarpal bone|phalanx of .* finger of hand|^Radius|^Ulna/i;
const REAL_FOOT_LEG_RX =
  /^(Talus|Calcaneus|Navicular|Cuboid|Intermediate cuneiform|Lateral cuneiform|Medial cuneiform)|metatarsal bone|phalanx of .* finger of foot|^Sesamoid bones of foot|^Tibia|^Fibula/i;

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
    color: 0xe6bd9a, // Natural warm East/Southeast Asian skin tone
    roughness: 0.70,
    clearcoat: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffe0c4),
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

  // --- RIGHT ZONE (X = +1.18): REAL Z-ANATOMY 3D HUMAN HAND & REAL Z-ANATOMY 3D HUMAN LEG/FOOT WITH GLOSSY NAILS! ---
  const handSurfaceGroup = new THREE.Group();
  handSurfaceGroup.position.set(1.18, 0.02, 0.06);
  nailGroup.add(handSurfaceGroup);

  const footSurfaceGroup = new THREE.Group();
  footSurfaceGroup.position.set(1.18, 0.02, 0.06);
  footSurfaceGroup.visible = false;
  nailGroup.add(footSurfaceGroup);

  const surfNailMat = new THREE.MeshPhysicalMaterial({ color: 0xf4b6b8, roughness: 0.14, clearcoat: 0.92, clearcoatRoughness: 0.1 });
  const asianSkinShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6bd9a, // Warm East/Southeast Asian skin tone wrapping real Z-Anatomy hand & foot anatomy!
    roughness: 0.66,
    clearcoat: 0.04,
    sheen: 0.28,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffe0c4),
  });
  const boneIvoryRealMat = new THREE.MeshPhysicalMaterial({ color: 0xebd7bc, roughness: 0.56, clearcoat: 0.06 });
  const distalHighlightMat = new THREE.MeshPhysicalMaterial({ color: 0xe6bd9a, roughness: 0.64, clearcoat: 0.04 });

  let zLimbsStarted = false;
  const ensureRealHandFootLoaded = () => {
    if (zLimbsStarted) return;
    zLimbsStarted = true;
    loadZAnatomyBody()
      .then((scene) => {
        // 1. REAL Z-ANATOMY HUMAN HAND (27 Bones + Real Dorsal/Palmar Hand Muscles in Warm Asian Skin Tone + 5 Glossy Fingernails!)
        const realHand = buildZAnatomySubset(scene, (_raw, clean) => REAL_HAND_RX.test(clean) || /interosseous.*hand|lumbrical.*hand|thenar|hypothenar|abductor pollicis brevis|opponens|extensor digitorum/i.test(clean), {
          targetHeight: 2.38,
          targetCenter: [0, 0.0, 0],
          rotateZ: Math.PI, // upright fingers pointing +Y
          rotateY: Math.PI * 0.92, // dorsal back of hand facing camera!
          sideFilter: 'left',
          materialFn: (clean) => {
            if (/interosseous|lumbrical|thenar|abductor|opponens|extensor/i.test(clean)) return asianSkinShellMat.clone();
            return /Distal phalanx/i.test(clean) ? distalHighlightMat.clone() : boneIvoryRealMat.clone();
          },
        });
        handSurfaceGroup.add(realHand);

        // Automatically mount a real glossy curved Fingernail Plate + Free Edge + Lunula onto EACH of the 5 real Distal Phalanges!
        realHand.updateMatrixWorld(true);
        const handInv = new THREE.Matrix4().copy(handSurfaceGroup.matrixWorld).invert();
        const nailAnchorMeshes = [];
        realHand.traverse((ch) => {
          if (ch.isMesh && /Distal phalanx/i.test(ch.userData?.anatomyLabel || ch.name || '')) {
            nailAnchorMeshes.push(ch);
          }
        });
        nailAnchorMeshes.forEach((m) => {
          const box = new THREE.Box3().setFromObject(m);
          const centerW = new THREE.Vector3();
          const sizeW = new THREE.Vector3();
          box.getCenter(centerW);
          box.getSize(sizeW);
          const localCenter = centerW.applyMatrix4(handInv);
          const nw = Math.max(0.068, Math.min(0.145, sizeW.x * 1.18));
          const nl = Math.max(0.088, Math.min(0.175, sizeW.y * 1.18));

          // Subtle warm Asian fingertip pulp cushion wrapping each distal phalanx + glossy fingernail on dorsal side!
          const tipPad = new THREE.Mesh(new THREE.CapsuleGeometry(nw * 0.56, nl * 0.85, 8, 14), asianSkinShellMat);
          tipPad.position.set(localCenter.x, localCenter.y, localCenter.z);
          handSurfaceGroup.add(tipPad);

          const ng = new THREE.Group();
          ng.position.set(localCenter.x, localCenter.y + nl * 0.10, localCenter.z + nw * 0.48);
          ng.rotation.x = Math.PI / 2;
          const plate = new THREE.Mesh(buildArchedSlabGeometry(nw, nl, 0.012, nw * 0.22), surfNailMat);
          plate.userData.anatomyLabel = `Fingernail Plate on ${m.userData?.anatomyLabel || 'Distal Phalanx'} (~3 mm/month Growth!)`;
          const fEdge = new THREE.Mesh(buildArchedSlabGeometry(nw * 0.94, nl * 0.26, 0.011, nw * 0.20), freeEdgeMat);
          fEdge.position.set(0, -0.002, -nl * 0.52);
          const lun = new THREE.Mesh(new THREE.CircleGeometry(nw * 0.28, 14, 0, Math.PI), lunulaMat);
          lun.rotation.x = -Math.PI / 2;
          lun.position.set(0, nw * 0.23, nl * 0.18);
          ng.add(plate, fEdge, lun);
          handSurfaceGroup.add(ng);
        });

        // 2. REAL Z-ANATOMY HUMAN LEG/ANKLE & 26-BONE FOOT (Warm Asian Skin Tone + 5 Real Glossy Toenails!)
        const realFootLeg = buildZAnatomySubset(scene, (_raw, clean) => REAL_FOOT_LEG_RX.test(clean) || /extensor digitorum brevis|extensor hallucis brevis|abductor hallucis|dorsal interosseous.*foot/i.test(clean), {
          targetHeight: 2.38,
          targetCenter: [0, 0.02, 0],
          rotateX: Math.PI * 0.28,
          rotateY: -Math.PI * 0.22,
          sideFilter: 'left',
          materialFn: (clean) => {
            if (/extensor|abductor|interosseous/i.test(clean)) return asianSkinShellMat.clone();
            return /Distal phalanx/i.test(clean) ? distalHighlightMat.clone() : boneIvoryRealMat.clone();
          },
        });
        footSurfaceGroup.add(realFootLeg);

        // Automatically mount a real glossy curved Toenail Plate + Free Edge onto EACH of the 5 real Distal Toe Phalanges!
        realFootLeg.updateMatrixWorld(true);
        const footInv = new THREE.Matrix4().copy(footSurfaceGroup.matrixWorld).invert();
        const toeAnchors = [];
        realFootLeg.traverse((ch) => {
          if (ch.isMesh && /Distal phalanx/i.test(ch.userData?.anatomyLabel || ch.name || '')) {
            toeAnchors.push(ch);
          }
        });
        toeAnchors.forEach((m) => {
          const box = new THREE.Box3().setFromObject(m);
          const centerW = new THREE.Vector3();
          const sizeW = new THREE.Vector3();
          box.getCenter(centerW);
          box.getSize(sizeW);
          const localCenter = centerW.applyMatrix4(footInv);
          const nw = Math.max(0.058, Math.min(0.155, sizeW.x * 1.22));
          const nl = Math.max(0.058, Math.min(0.135, sizeW.z * 1.15));

          const toePad = new THREE.Mesh(new THREE.SphereGeometry(nw * 0.62, 12, 10), asianSkinShellMat);
          toePad.scale.set(1.0, 0.82, 1.18);
          toePad.position.set(localCenter.x, localCenter.y, localCenter.z);
          footSurfaceGroup.add(toePad);

          const ng = new THREE.Group();
          ng.position.set(localCenter.x, localCenter.y + nw * 0.44, localCenter.z + nl * 0.14);
          ng.rotation.x = 0.38;
          const plate = new THREE.Mesh(buildArchedSlabGeometry(nw, nl, 0.012, nw * 0.20), surfNailMat);
          plate.userData.anatomyLabel = `Toenail Plate on ${m.userData?.anatomyLabel || 'Distal Toe Phalanx'} (~1 mm/month Growth!)`;
          const fEdge = new THREE.Mesh(buildArchedSlabGeometry(nw * 0.94, nl * 0.28, 0.011, nw * 0.18), freeEdgeMat);
          fEdge.position.set(0, -0.002, nl * 0.52);
          ng.add(plate, fEdge);
          footSurfaceGroup.add(ng);
        });
      })
      .catch(() => {});
  };

  addPin(nailGroup, 'Nail Plate · Lunula · Free Edge (Hard α-Keratin)', [-1.22, 1.24, 0.18], '#ec4899', 'Hard α-keratin plate resting on the vascular Nail Bed! Pale crescent Lunula marks the distal edge of the Nail Matrix; Hyponychium seals under the Free Edge.');
  addPin(nailGroup, 'Nail Matrix · Dermis · Digital Vessels & Nerves', [-1.96, 0.12, 0.18], '#ef4444', 'Nail Matrix stem cells divide continuously (~3 mm/mo fingernails, ~1 mm/mo toenails). Dense digital capillaries allow bedside Capillary Refill (<2s) & pulse oximetry!');
  addPin(nailGroup, 'Distal Phalanx Bone (Trabecular Core) & Pulp', [-1.22, -1.04, 0.18], '#d97706', 'Nail bed adheres directly to the Distal Phalanx periosteum! Look for Finger Clubbing (loss of Lovibond angle) in chronic hypoxia/lung disease & Koilonychia in Iron Deficiency!');
  addPin(nailGroup, 'Real Z-Anatomy 3D Hand & Leg/Foot With 5 Nails', [1.18, 1.24, 0.18], '#0284c7', 'Real anatomical 3D Hand (27 bones + 5 fingernails) & Lower Leg/Foot (Tibia/Fibula + 26 foot bones + 5 toenails)! Toggle Hand vs. Foot below!');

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
    if (root.visible && nailGroup.visible && !zLimbsStarted) {
      ensureRealHandFootLoaded();
    }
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
