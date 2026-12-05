import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makePinLabel } from '../labels.js';

const WEBXR_REAL_HAND_URL =
  'https://cdn.jsdelivr.net/npm/@webxr-input-profiles/assets@latest/dist/profiles/generic-hand/right.glb';

/**
 * Helper: Build a smooth sculpted human forefoot dorsum block (matching podiatry practice foot silhouette!)
 */
function buildSculptedForefootGeometry() {
  // High-res box sculpted into a natural human forefoot: wider across metatarsal heads (+Z),
  // gently tapered proximally (-Z), smooth transverse arch across top (+Y), flat medial-arch sole (-Y),
  // and 5 subtle dorsal extensor tendon ridges leading cleanly into the 5 toes!
  const geo = new THREE.BoxGeometry(1.18, 0.44, 1.12, 32, 12, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / 0.59; // -1 (medial/Hallux) .. +1 (lateral/5th toe)
    const nz = z / 0.56; // -1 (proximal ankle cut) .. +1 (distal toe web line)
    const ny = y / 0.22; // -1 (sole) .. +1 (dorsum)

    // Taper smoothly proximally (ankle narrower than forefoot ball) & angle distal toe web diagonally!
    const widthScale = THREE.MathUtils.lerp(0.76, 1.04, (nz + 1) * 0.5);
    x *= widthScale;

    // Distal toe-web parabola: Hallux (-X) & 2nd toe extend furthest forward (+Z), 5th toe (+X) sweeps back!
    if (nz > 0) {
      z -= Math.max(0, nx + 0.35) * 0.24 * nz;
    }

    // Smooth dorsal instep slope (taller proximally near ankle, gently tapering down toward toes!)
    const heightScale = THREE.MathUtils.lerp(1.18, 0.58, (nz + 1) * 0.5);
    if (y > 0) {
      // Rounded cross-sectional instep dome + subtle extensor tendon ridges
      const dome = Math.cos(Math.min(1, Math.abs(nx)) * Math.PI * 0.48);
      const tendons = Math.sin((nx * 2.5 + 0.4) * Math.PI) * 0.012 * Math.max(0, nz);
      y = y * heightScale * (0.62 + 0.38 * dome) + tendons;
    } else {
      // Gentle anatomical plantar arch + rounded edges
      const edgeLift = Math.pow(Math.abs(nx), 2.4) * 0.06;
      const medialArch = Math.max(0, -nx) * (1 - nz * nz) * 0.05;
      y = y * 0.52 + edgeLift + medialArch;
    }

    // Round distal toe-web border & lateral margins organically so the 5 toes blend seamlessly into the forefoot!
    if (nz > 0.72) {
      const distRound = (nz - 0.72) / 0.28;
      y *= 1 - distRound * distRound * 0.38;
    }
    if (nz > -0.92) {
      const roundXY = Math.sqrt(Math.max(0.45, 1 - ny * ny * 0.22));
      x *= roundXY;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Build an organically sculpted human toe (tapered shaft + plump distal toe pad + slight plantar curve!)
 */
function buildSculptedToeGeometry(radius, length) {
  const geo = new THREE.CapsuleGeometry(radius, length, 14, 24);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const halfL = length * 0.5 + radius;
    const nz = z / halfL; // -1 (base) .. +1 (tip)
    // Natural anatomical toe profile: slightly narrower mid-shaft, fuller rounded distal pad, flatter dorsal nail bed!
    const waist = 1.0 - Math.exp(-Math.pow((nz + 0.12) / 0.42, 2)) * 0.12 + Math.max(0, nz - 0.25) * 0.08;
    x *= waist;
    y *= 0.80 * waist;
    if (y > 0 && nz > 0.05) {
      // Gently flatten dorsal distal surface so the curved Toenail Plate nests seamlessly!
      y *= 0.88;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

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

  // --- RIGHT ZONE (X = +1.18): REAL SKIN-COVERED 3D HUMAN HAND (WebXR GLB) & SCULPTED ASIAN-SKIN 5-TOE FOREFOOT! ---
  const handSurfaceGroup = new THREE.Group();
  handSurfaceGroup.position.set(1.18, -0.02, 0.08);
  nailGroup.add(handSurfaceGroup);

  const footSurfaceGroup = new THREE.Group();
  footSurfaceGroup.position.set(1.18, -0.04, 0.08);
  footSurfaceGroup.rotation.set(0.95, -0.10, 0.04); // Clean podiatry dorsal view showing ALL 5 sculpted toes & nails!
  footSurfaceGroup.visible = false;
  nailGroup.add(footSurfaceGroup);

  // Realistic natural warm East/Southeast Asian skin material (matte velvety finish — zero plastic shine!)
  const asianSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6bd9a,
    emissive: 0x3b1e0e,
    emissiveIntensity: 0.05,
    roughness: 0.72,
    metalness: 0.0,
    clearcoat: 0.0,
    sheen: 0.30,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xffe2c8),
  });
  const surfNailMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2b5b5,
    roughness: 0.16,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
  });
  const cuticleFoldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4a07e,
    roughness: 0.72,
  });

  // 1. REAL STUDIO-SCULPTED SKIN-COVERED 3D HUMAN HAND (MIT WebXR Generic Hand GLB + 5 Glossy Fingernails!)
  let webxrHandStarted = false;
  const ensureRealHandLoaded = () => {
    if (webxrHandStarted) return;
    webxrHandStarted = true;
    const loader = new GLTFLoader();
    loader.load(
      WEBXR_REAL_HAND_URL,
      (gltf) => {
        const handModel = gltf.scene;
        handModel.traverse((ch) => {
          if (ch.isMesh) {
            ch.material = asianSkinMat;
            ch.userData.anatomyLabel = 'Real 3D Human Hand (Dorsal Skin, Knuckles & 5 Fingers — Warm Asian Skin Tone)';
          }
        });

        // Orient real WebXR hand upright (fingers pointing +Y, dorsal back of hand facing +Z camera!)
        // In WebXR right.glb: fingers extend along -Z, dorsal back points +Y, thumb points -X!
        const handHolder = new THREE.Group();
        handModel.rotation.set(Math.PI / 2 - 0.38, -0.42, -0.22); // Natural dorsal upward hand angle hiding wrist cut & showcasing the nail!
        handHolder.add(handModel);

        handHolder.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(handHolder);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        const sc = 2.32 / Math.max(sz.x, sz.y, sz.z, 0.001);
        handHolder.scale.setScalar(sc);
        handHolder.updateMatrixWorld(true);
        const postBox = new THREE.Box3().setFromObject(handHolder);
        const postCenter = new THREE.Vector3();
        postBox.getCenter(postCenter);
        handHolder.position.sub(postCenter);
        handSurfaceGroup.add(handHolder);

        // Automatically attach 5 realistic glossy curved Fingernails directly onto the 5 real distal phalanx joints!
        handHolder.updateMatrixWorld(true);
        const invMat = new THREE.Matrix4().copy(handSurfaceGroup.matrixWorld).invert();
        const fingerDefs = [
          { distal: 'thumb-phalanx-distal', tip: 'thumb-tip', label: 'Thumb Fingernail Plate', w: 0.145, l: 0.175, isThumb: true },
          { distal: 'index-finger-phalanx-distal', tip: 'index-finger-tip', label: 'Index Fingernail Plate', w: 0.125, l: 0.165 },
          { distal: 'middle-finger-phalanx-distal', tip: 'middle-finger-tip', label: 'Middle Fingernail Plate', w: 0.132, l: 0.175 },
          { distal: 'ring-finger-phalanx-distal', tip: 'ring-finger-tip', label: 'Ring Fingernail Plate', w: 0.122, l: 0.165 },
          { distal: 'pinky-finger-phalanx-distal', tip: 'pinky-finger-tip', label: 'Pinky Fingernail Plate', w: 0.102, l: 0.145 },
        ];
        fingerDefs.forEach((fd) => {
          const dNode = handModel.getObjectByName(fd.distal);
          const tNode = handModel.getObjectByName(fd.tip);
          if (!dNode || !tNode) return;
          const pDist = new THREE.Vector3();
          const pTip = new THREE.Vector3();
          dNode.getWorldPosition(pDist).applyMatrix4(invMat);
          tNode.getWorldPosition(pTip).applyMatrix4(invMat);

          const dir = new THREE.Vector3().subVectors(pTip, pDist);
          const len = dir.length();
          if (len < 0.01) return;
          dir.normalize();

          // Place curved glossy nail plate flush on dorsal (+Z) side of distal phalanx!
          const nailPos = new THREE.Vector3().lerpVectors(pDist, pTip, 0.52);
          nailPos.z += fd.w * 0.44;
          if (fd.isThumb) {
            nailPos.x -= 0.025;
            nailPos.z -= 0.01;
          }

          const ng = new THREE.Group();
          ng.position.copy(nailPos);
          // Align nail longitudinal axis (-Z of buildArchedSlabGeometry -> finger tip direction) & dorsal +Y -> +Z
          const upDorsal = new THREE.Vector3(fd.isThumb ? -0.45 : 0, 0, 1).normalize();
          const rightAxis = new THREE.Vector3().crossVectors(dir, upDorsal).normalize();
          const trueUp = new THREE.Vector3().crossVectors(rightAxis, dir).normalize();
          const rotMat = new THREE.Matrix4().makeBasis(rightAxis, trueUp, dir.clone().negate());
          ng.quaternion.setFromRotationMatrix(rotMat);

          const plate = new THREE.Mesh(buildArchedSlabGeometry(fd.w, fd.l, 0.012, fd.w * 0.22), surfNailMat);
          plate.userData.anatomyLabel = `${fd.label} (Hard α-Keratin · ~3 mm/month Growth!)`;
          const fEdge = new THREE.Mesh(buildArchedSlabGeometry(fd.w * 0.94, fd.l * 0.24, 0.011, fd.w * 0.20), freeEdgeMat);
          fEdge.position.set(0, -0.002, -fd.l * 0.50);
          const lun = new THREE.Mesh(new THREE.CircleGeometry(fd.w * 0.28, 14, 0, Math.PI), lunulaMat);
          lun.rotation.x = -Math.PI / 2;
          lun.position.set(0, fd.w * 0.23, fd.l * 0.16);
          ng.add(plate, fEdge, lun);
          handSurfaceGroup.add(ng);
        });
      },
      undefined,
      () => {}
    );
  };

  // 2. REALISTIC STUDIO-SCULPTED PODIATRY 5-TOE FOREFOOT MODEL (Warm Asian Skin Tone — Matching Silicone Reference!)
  const forefootMesh = new THREE.Mesh(buildSculptedForefootGeometry(), asianSkinMat);
  forefootMesh.position.set(0.02, 0.0, -0.36);
  forefootMesh.userData.anatomyLabel = 'Human Forefoot Dorsum & Ankle Cutaway (Warm Asian Skin Tone — Metatarsal Arch)';
  footSurfaceGroup.add(forefootMesh);

  // Clean subtle cutaway plane cap at proximal ankle end (just like the podiatry training model!)
  const cutCap = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshStandardMaterial({ color: 0xf0d6be, roughness: 0.78 })
  );
  cutCap.scale.set(1.02, 0.56, 1.0);
  cutCap.position.set(0.02, 0.04, -0.92);
  cutCap.rotation.y = Math.PI;
  footSurfaceGroup.add(cutCap);

  // 5 Sleek, Anatomically Separated, Sculpted Human Toes (Hallux -> 5th Toe) with Recessed Cuticle Folds & Glossy Toenails!
  const podiatryToes = [
    { x: -0.44, z: 0.34, r: 0.165, len: 0.34, nw: 0.245, nl: 0.235, rotY: 0.04, name: 'Great Toe (Hallux) Toenail — Widest Plate; #1 Site of Ingrown Toenail (Onychocryptosis)!' },
    { x: -0.14, z: 0.38, r: 0.105, len: 0.35, nw: 0.145, nl: 0.155, rotY: 0.01, name: '2nd Toe Nail (Grows ~1 mm/month — 3× Slower Than Fingernails!)' },
    { x: 0.11, z: 0.31, r: 0.095, len: 0.31, nw: 0.130, nl: 0.140, rotY: -0.02, name: '3rd Toe Nail (Hard Keratin Shield Protecting Distal Toe Phalanx)' },
    { x: 0.33, z: 0.21, r: 0.086, len: 0.26, nw: 0.115, nl: 0.125, rotY: -0.05, name: '4th Toe Nail' },
    { x: 0.51, z: 0.08, r: 0.075, len: 0.20, nw: 0.098, nl: 0.105, rotY: -0.10, name: '5th (Little) Toe Nail' },
  ];
  podiatryToes.forEach((t) => {
    const tg = new THREE.Group();
    tg.position.set(t.x, -0.02, t.z);
    tg.rotation.y = t.rotY;

    const toeBody = new THREE.Mesh(buildSculptedToeGeometry(t.r, t.len), asianSkinMat);
    toeBody.userData.anatomyLabel = t.name;

    // Subtle Proximal Cuticle Rim (Eponychium) framing each toenail!
    const cutRim = new THREE.Mesh(new THREE.TorusGeometry(t.nw * 0.48, t.r * 0.075, 8, 16, Math.PI), cuticleFoldMat);
    cutRim.rotation.x = -Math.PI / 2;
    cutRim.position.set(0, t.r * 0.65, t.len * 0.12);

    // Glossy Pink-Translucent Curved Toenail Plate + Crisp White Free Edge!
    const tn = new THREE.Mesh(buildArchedSlabGeometry(t.nw, t.nl, 0.016, t.r * 0.16), surfNailMat);
    tn.position.set(0, t.r * 0.62, t.len * 0.28);
    tn.userData.anatomyLabel = t.name;

    const tf = new THREE.Mesh(buildArchedSlabGeometry(t.nw * 0.94, t.nl * 0.24, 0.015, t.r * 0.14), freeEdgeMat);
    tf.position.set(0, t.r * 0.61, t.len * 0.28 + t.nl * 0.50);

    tg.add(toeBody, cutRim, tn, tf);
    footSurfaceGroup.add(tg);
  });

  addPin(nailGroup, 'Nail Plate · Lunula · Free Edge (Hard α-Keratin)', [-1.22, 1.24, 0.18], '#ec4899', 'Hard α-keratin plate resting on the vascular Nail Bed! Pale crescent Lunula marks the distal edge of the Nail Matrix; Hyponychium seals under the Free Edge.');
  addPin(nailGroup, 'Nail Matrix · Dermis · Digital Vessels & Nerves', [-1.96, 0.12, 0.18], '#ef4444', 'Nail Matrix stem cells divide continuously (~3 mm/mo fingernails, ~1 mm/mo toenails). Dense digital capillaries allow bedside Capillary Refill (<2s) & pulse oximetry!');
  addPin(nailGroup, 'Distal Phalanx Bone (Trabecular Core) & Pulp', [-1.22, -1.04, 0.18], '#d97706', 'Nail bed adheres directly to the Distal Phalanx periosteum! Look for Finger Clubbing (loss of Lovibond angle) in chronic hypoxia/lung disease & Koilonychia in Iron Deficiency!');
  addPin(nailGroup, 'Real 3D Hand & Sculpted 5-Toe Forefoot (Warm Asian Skin Tone)', [1.18, 1.24, 0.18], '#0284c7', 'Real skin-covered 3D Human Hand (5 glossy fingernails) & Sculpted 5-Toe Forefoot (Hallux–5th Toe toenails)! Toggle Hand vs. Foot below!');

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
    if (root.visible && nailGroup.visible && !webxrHandStarted) {
      ensureRealHandLoaded();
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
