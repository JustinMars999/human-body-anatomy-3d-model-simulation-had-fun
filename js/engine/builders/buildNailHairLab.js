import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

/**
 * Helper: Clip a single triangle against a plane (dot(v, n) >= d) via Sutherland-Hodgman,
 * returning 0, 1, or 2 triangles so cropped anatomical cuts (e.g. wrist cuff) are razor-flat with ZERO sawtooth edges!
 */
function clipPolygonByPlane(poly, normal, d) {
  if (!poly.length) return [];
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const next = poly[(i + 1) % poly.length];
    const dc = curr.dot(normal) - d;
    const dn = next.dot(normal) - d;
    const inC = dc >= 0;
    const inN = dn >= 0;
    if (inC && inN) {
      out.push(next.clone());
    } else if (inC && !inN) {
      const t = dc / (dc - dn);
      out.push(curr.clone().lerp(next, t));
    } else if (!inC && inN) {
      const t = dc / (dc - dn);
      out.push(curr.clone().lerp(next, t));
      out.push(next.clone());
    }
  }
  return out;
}

/**
 * Helper: Extract a clean plane-clipped subregion (e.g. Left Hand & Wrist)
 * directly from the genuine high-resolution NIH Visible Human CT Skin Mesh (3d-vh-m-skin.glb)!
 */
function extractClippedSkinSubregion(model, planes, capPlaneIdx = -1) {
  model.updateMatrixWorld(true);
  const outPos = [];
  const capPts = [];
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();

  model.traverse((ch) => {
    if (!ch.isMesh || !ch.geometry) return;
    const geom = ch.geometry;
    const pos = geom.attributes.position;
    if (!pos) return;
    const matWorld = ch.matrixWorld;
    const idx = geom.index;

    const pushTri = (i0, i1, i2) => {
      vA.fromBufferAttribute(pos, i0).applyMatrix4(matWorld);
      vB.fromBufferAttribute(pos, i1).applyMatrix4(matWorld);
      vC.fromBufferAttribute(pos, i2).applyMatrix4(matWorld);
      let poly = [vA.clone(), vB.clone(), vC.clone()];
      for (let p = 0; p < planes.length; p++) {
        poly = clipPolygonByPlane(poly, planes[p].normal, planes[p].d);
        if (poly.length < 3) return;
      }
      for (let k = 1; k < poly.length - 1; k++) {
        const a = poly[0], b = poly[k], c = poly[k + 1];
        outPos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
      if (capPlaneIdx >= 0) {
        const cp = planes[capPlaneIdx];
        for (const pt of poly) {
          if (Math.abs(pt.dot(cp.normal) - cp.d) < 1e-4) capPts.push(pt.clone());
        }
      }
    };

    if (idx) {
      for (let i = 0; i < idx.count; i += 3) pushTri(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
    } else {
      for (let i = 0; i < pos.count; i += 3) pushTri(i, i + 1, i + 2);
    }
  });

  if (outPos.length < 9) return null;

  // Optionally seal the flat wrist cut with a smooth centroid triangle fan so it looks like a solid medical model!
  if (capPlaneIdx >= 0 && capPts.length >= 6) {
    const cp = planes[capPlaneIdx];
    const center = new THREE.Vector3();
    for (const p of capPts) center.add(p);
    center.divideScalar(capPts.length);
    const upRef = Math.abs(cp.normal.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const uAxis = new THREE.Vector3().crossVectors(upRef, cp.normal).normalize();
    const vAxis = new THREE.Vector3().crossVectors(cp.normal, uAxis).normalize();
    const ordered = capPts
      .map((p) => {
        const rel = p.clone().sub(center);
        return { p, ang: Math.atan2(rel.dot(vAxis), rel.dot(uAxis)) };
      })
      .sort((a, b) => a.ang - b.ang);
    for (let i = 0; i < ordered.length; i++) {
      const a = ordered[i].p;
      const b = ordered[(i + 1) % ordered.length].p;
      outPos.push(center.x, center.y, center.z, b.x, b.y, b.z, a.x, a.y, a.z);
    }
  }

  const subGeo = new THREE.BufferGeometry();
  subGeo.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  subGeo.computeVertexNormals();
  return subGeo;
}

/**
 * Helper: High-resolution procedural CanvasTexture for natural photorealistic human nails
 * (soft translucent warm pink nail bed + delicate milky half-moon lunula + subtle natural off-white free edge + micro-keratin striations — ZERO chunky plastic strips!).
 */
let _cachedNaturalNailTex = null;
function getNaturalNailTexture() {
  if (_cachedNaturalNailTex) return _cachedNaturalNailTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Base gradient from proximal cuticle (y = 0) -> warm pink nail bed -> soft off-white free edge (y = 256)
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.00, '#e8c4b8'); // Soft skin-blended cuticle edge
  g.addColorStop(0.10, '#f3d7cf');
  g.addColorStop(0.24, '#f2c1be'); // Healthy translucent pink nail bed
  g.addColorStop(0.76, '#efb6b3');
  g.addColorStop(0.84, '#f4ddd6'); // Soft onychodermal transition band
  g.addColorStop(0.90, '#f8f2e9'); // Natural semi-translucent creamy-white free edge
  g.addColorStop(1.00, '#f5eee4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle milky half-moon Lunula crescent at proximal base (y = 0..56)
  const lunG = ctx.createRadialGradient(128, 12, 6, 128, 14, 78);
  lunG.addColorStop(0.0, 'rgba(255, 250, 246, 0.85)');
  lunG.addColorStop(0.65, 'rgba(255, 246, 242, 0.55)');
  lunG.addColorStop(1.0, 'rgba(255, 246, 242, 0.0)');
  ctx.fillStyle = lunG;
  ctx.beginPath();
  ctx.ellipse(128, 14, 82, 44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle side shading so lateral nail margins curve organically into the lateral nail folds
  const sideG = ctx.createLinearGradient(0, 0, 256, 0);
  sideG.addColorStop(0.0, 'rgba(180, 120, 108, 0.28)');
  sideG.addColorStop(0.14, 'rgba(255, 255, 255, 0.0)');
  sideG.addColorStop(0.50, 'rgba(255, 255, 255, 0.14)');
  sideG.addColorStop(0.86, 'rgba(255, 255, 255, 0.0)');
  sideG.addColorStop(1.0, 'rgba(180, 120, 108, 0.28)');
  ctx.fillStyle = sideG;
  ctx.fillRect(0, 0, 256, 256);

  // Ultra-faint longitudinal keratin striations for natural close-up realism
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 18; x < 240; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, 246);
    ctx.stroke();
  }

  _cachedNaturalNailTex = new THREE.CanvasTexture(c);
  _cachedNaturalNailTex.colorSpace = THREE.SRGBColorSpace;
  return _cachedNaturalNailTex;
}

/**
 * Helper: Build a SINGLE unified photorealistic curved 3D Nail Plate mesh (rounded oval silhouette + transverse C-arch + smooth natural texture + optional recessed skin fold rim).
 * Zero overlapping sub-meshes, zero chunky white bars, zero Z-fighting!
 */
function buildSurfaceNailOverlay(width, length, archH, includeFold = false, foldMat = null) {
  const g = new THREE.Group();
  const segX = 20;
  const segZ = 18;
  const geo = new THREE.PlaneGeometry(width, length, segX, segZ);
  geo.rotateX(-Math.PI / 2); // Lies in XZ plane: -Z = proximal cuticle, +Z = distal free edge; +Y = dorsal normal

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);  // -1..1
    const nz = z / (length * 0.5); // -1 (cuticle) .. +1 (free edge)

    // Smooth anatomical rounded-square / oval nail outline (tapers smoothly at cuticle & rounded distal tip!)
    const proxT = Math.max(0, -nz - 0.35) / 0.65;
    const distT = Math.max(0, nz - 0.55) / 0.45;
    const outlineScale = (1 - proxT * proxT * 0.36) * (1 - distT * distT * 0.28);

    // Transverse C-arch hugging the convex finger/toe + subtle natural longitudinal dome
    const archY = (1 - nx * nx) * archH + (1 - nz * nz) * (archH * 0.16);
    pos.setXYZ(i, x * outlineScale, archY, z);

    // Map UV so v=1 (top of canvas = cuticle/lunula) is at -Z and v=0 (bottom of canvas = free edge) is at +Z!
    uv.setXY(i, 0.5 + nx * 0.5, 0.5 - nz * 0.5);
  }
  geo.computeVertexNormals();

  const nailMat = new THREE.MeshPhysicalMaterial({
    map: getNaturalNailTexture(),
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.90,
    clearcoatRoughness: 0.12,
    sheen: 0.15,
    sheenColor: new THREE.Color(0xfff4f0),
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });

  const plate = new THREE.Mesh(geo, nailMat);
  g.add(plate);

  // Subtle sculpted skin fold framing proximal & lateral nail margins (for recessed toenails!)
  if (includeFold && foldMat) {
    const foldCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-width * 0.51, archH * 0.18, length * 0.24),
      new THREE.Vector3(-width * 0.52, archH * 0.28, -length * 0.16),
      new THREE.Vector3(-width * 0.38, archH * 0.34, -length * 0.46),
      new THREE.Vector3(0, archH * 0.46, -length * 0.52),
      new THREE.Vector3(width * 0.38, archH * 0.34, -length * 0.46),
      new THREE.Vector3(width * 0.52, archH * 0.28, -length * 0.16),
      new THREE.Vector3(width * 0.51, archH * 0.18, length * 0.24),
    ]);
    const foldTube = new THREE.Mesh(
      new THREE.TubeGeometry(foldCurve, 26, Math.max(0.011, width * 0.068), 10, false),
      foldMat
    );
    g.add(foldTube);
  }
  return g;
}

/**
 * Helper: Build a sleek, flush anatomical 5-toe Asian-skin Forefoot (matching medical silicone foot models!)
 * Zero overhanging dorsal lump or shadow cliff: the slim anatomical forefoot dorsum slopes smoothly flush into all 5 toes!
 */
function buildOrganicFiveToeFoot(skinMat, onLabel) {
  const foot = new THREE.Group();

  // 1. SLEEK FLUSH FOREFOOT DORSUM (low-profile instep sloping continuously right into the 5 toe roots — ZERO puffy overhang!)
  const segZ = 32;
  const segA = 44;
  const zMin = -0.58; // Compact flat studio cut matching medical silicone forefoot models
  const zMax = 0.20;  // Flush metatarsal web line seamlessly meeting all 5 toes
  const pos = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const t = iz / segZ; // 0 = rear studio cut, 1 = front metatarsal web line
    const halfW = 0.49 + Math.sin(t * Math.PI * 0.85) * 0.13 - Math.pow(Math.max(0, t - 0.82) / 0.18, 2) * 0.05;
    const centerX = -0.01 + Math.sin(t * Math.PI) * 0.02;
    // Sleek low-profile instep height that matches the exact dorsal height of the 5 toes at t=1 (zero cliff!)
    const topH = 0.22 * (1 - 0.50 * Math.pow(t, 0.90)); // 0.22 at rear cut -> 0.110 flush with toes!
    const botH = 0.115 * (1 - 0.15 * t);
    const baseZ = zMin + (zMax - zMin) * t;

    for (let ia = 0; ia <= segA; ia++) {
      const ang = (ia / segA) * Math.PI * 2;
      const ca = Math.cos(ang); // -1 = medial (Hallux), +1 = lateral (Little toe)
      const sa = Math.sin(ang); // +1 = dorsal top, -1 = plantar sole

      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.88);
      const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.86);

      const x = centerX + sx * halfW;
      // Gentle anatomical medial-to-lateral slope matching toe height gradient (Hallux higher, 5th toe lower!)
      const medialSlope = sa > 0 ? -ca * 0.022 * sa : 0;
      const tendon = sa > 0.35 ? Math.sin(ca * Math.PI * 4.5) * 0.005 * sa * Math.sin(t * Math.PI) : 0;
      const y = sa >= 0 ? sy * topH + medialSlope + tendon : sy * botH;

      // Diagonal anatomical metatarsal contour matching the 5 toe bases smoothly!
      const diagZ = t * (-ca * 0.16 - (ca > 0.2 ? (ca - 0.2) * 0.10 : 0));
      const z = baseZ + diagZ;
      pos.push(x, y, z);
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ia = 0; ia < segA; ia++) {
      const a = iz * (segA + 1) + ia;
      const b = a + (segA + 1);
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  // Seal rear studio cut cleanly & seal front metatarsal web core
  const rearCenterIdx = pos.length / 3;
  pos.push(-0.01, 0.05, zMin);
  for (let ia = 0; ia < segA; ia++) indices.push(rearCenterIdx, ia + 1, ia);
  const frontCenterIdx = pos.length / 3;
  pos.push(-0.01, 0.0, zMax);
  const frontRingStart = segZ * (segA + 1);
  for (let ia = 0; ia < segA; ia++) indices.push(frontCenterIdx, frontRingStart + ia, frontRingStart + ia + 1);

  const foreGeo = new THREE.BufferGeometry();
  foreGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  foreGeo.setIndex(indices);
  foreGeo.computeVertexNormals();
  const foreMesh = new THREE.Mesh(foreGeo, skinMat);
  foreMesh.userData.anatomyLabel = 'Human Forefoot & Dorsal Instep (Warm Asian Skin Tone · Smooth Anatomical Arch)';
  foot.add(foreMesh);

  // 2. FIVE SEAMLESSLY BLENDED ORGANIC TOES (Hallux + Toes 2–5) FLUSH WITH FOREFOOT DORSUM + PHOTOREALISTIC TOENAILS!
  const toeSpecs = [
    // [label, baseX, baseZ, length, rx, ry, yaw, nailW, nailL]
    ['Hallux (1st Big Toe) & Toenail', -0.44, 0.25, 0.54, 0.172, 0.124, -0.04, 0.215, 0.215],
    ['2nd Toe & Toenail',              -0.14, 0.23, 0.47, 0.110, 0.102,  0.00, 0.128, 0.155],
    ['3rd Toe & Toenail',               0.11, 0.17, 0.42, 0.100, 0.095,  0.04, 0.114, 0.140],
    ['4th Toe & Toenail',               0.33, 0.09, 0.35, 0.090, 0.086,  0.08, 0.098, 0.122],
    ['5th (Little) Toe & Toenail',      0.51, -0.02, 0.27, 0.080, 0.076,  0.14, 0.082, 0.100],
  ];

  toeSpecs.forEach(([label, bx, bz, len, rx, ry, yaw, nw, nl]) => {
    const toePivot = new THREE.Group();
    // Seated flush with the sloped forefoot dorsum (y=0.005) and rooted deeper inside (-0.18) so zero overhang seam exists!
    toePivot.position.set(bx, 0.005, bz - 0.18);
    toePivot.rotation.set(0.04, yaw, 0);
    foot.add(toePivot);

    const tSegZ = 22;
    const tSegA = 24;
    const tPos = [];
    const tIdx = [];
    const totalLen = len + 0.18;
    for (let iz = 0; iz <= tSegZ; iz++) {
      const u = iz / tSegZ;
      const z = u * totalLen;
      let rScale = 1.0;
      if (u < 0.22) {
        // Gentle flare at base blending seamlessly into forefoot web!
        rScale = 1.12 - u * 0.55;
      } else if (u < 0.74) {
        const m = (u - 0.22) / 0.52;
        rScale = 1.0 - Math.sin(m * Math.PI) * 0.06 + Math.sin(m * Math.PI * 2) * 0.02;
      } else {
        const cap = (u - 0.74) / 0.26;
        rScale = Math.sqrt(Math.max(0.0001, 1 - cap * cap)) * 0.98;
      }
      const yOff = -Math.pow(u, 1.6) * 0.026;

      for (let ia = 0; ia <= tSegA; ia++) {
        const ang = (ia / tSegA) * Math.PI * 2;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const dorsalFlat = sa > 0.35 && u > 0.52 && u < 0.88 ? 0.90 : 1.0;
        tPos.push(ca * rx * rScale, sa * ry * rScale * dorsalFlat + yOff, z);
      }
    }
    for (let iz = 0; iz < tSegZ; iz++) {
      for (let ia = 0; ia < tSegA; ia++) {
        const a = iz * (tSegA + 1) + ia;
        const b = a + (tSegA + 1);
        const c = b + 1;
        const d = a + 1;
        tIdx.push(a, b, d, b, c, d);
      }
    }
    const toeGeo = new THREE.BufferGeometry();
    toeGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
    toeGeo.setIndex(tIdx);
    toeGeo.computeVertexNormals();
    const toeMesh = new THREE.Mesh(toeGeo, skinMat);
    toeMesh.userData.anatomyLabel = label;
    toePivot.add(toeMesh);

    // Photorealistic single-mesh curved toenail + delicate skin fold rim seated cleanly on dorsal distal phalanx!
    const nail = buildSurfaceNailOverlay(nw, nl, ry * 0.22, true, skinMat);
    nail.position.set(0, ry * 0.82 - 0.016, totalLen * 0.74);
    nail.rotation.x = 0.06;
    nail.userData.anatomyLabel = `${label} (Hard α-Keratin · ~1 mm/month Growth)`;
    toePivot.add(nail);
  });

  if (onLabel) foot.userData.anatomyLabel = onLabel;
  return foot;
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

  // --- RIGHT ZONE (X = +1.18): REAL HIGH-POLY NIH VISIBLE HUMAN CT SKIN HAND & FOOT (WARM ASIAN SKIN TONE!) ---
  const handSurfaceGroup = new THREE.Group();
  handSurfaceGroup.position.set(1.18, 0.02, 0.08);
  nailGroup.add(handSurfaceGroup);

  const footSurfaceGroup = new THREE.Group();
  footSurfaceGroup.position.set(1.18, -0.02, 0.08);
  footSurfaceGroup.visible = false;
  nailGroup.add(footSurfaceGroup);

  // Realistic natural warm East/Southeast Asian skin material (smooth matte velvety skin — zero plastic glare!)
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
    side: THREE.DoubleSide,
  });

  // 1. STUDIO-SCULPTED ORGANIC 5-TOE FOREFOOT & TOENAILS (Warm Asian Skin Tone — Zero Boxy Edges!)
  const organicFoot = buildOrganicFiveToeFoot(
    asianSkinMat,
    'Human 5-Toe Forefoot & Toenails (Warm Asian Skin Tone · Extensor Tendons · Recessed Keratin Toenails!)'
  );
  organicFoot.scale.setScalar(1.20);
  // Display in crisp upright dorsal-front 3/4 view matching clinical podiatry/dermatology silicone foot models!
  organicFoot.rotation.set(1.12, -0.06, 0.04);
  organicFoot.position.set(0.02, -0.06, 0.04);
  footSurfaceGroup.add(organicFoot);

  // 2. REAL HIGH-RESOLUTION NIH VISIBLE HUMAN CT 3D HAND (Razor-Flat Plane-Clipped Wrist + 5 Glossy Fingernails!)
  let nihSkinStarted = false;
  const ensureRealHandFootLoaded = () => {
    if (nihSkinStarted) return;
    nihSkinStarted = true;
    const skinMeta = NIH_ORGANS.skin_shell;
    loadNihAlignedOrgan({
      url: skinMeta.url,
      tr: skinMeta.tr,
      dim: skinMeta.dim,
      name: 'Real NIH Visible Human CT Skin',
      materialFn: () => asianSkinMat,
    })
      .then((skinModel) => {
        skinModel.updateMatrixWorld(true);
        const bodyBox = new THREE.Box3().setFromObject(skinModel);
        const bMin = bodyBox.min;
        const bCenter = new THREE.Vector3();
        const bSize = new THREE.Vector3();
        bodyBox.getCenter(bCenter);
        bodyBox.getSize(bSize);

        // Exact plane-clipped Left Hand & Wrist (zero jagged sawtooth cut + clean sealed wrist cap!)
        const handCutX = bCenter.x + bSize.x * 0.34;
        const handMinY = bMin.y + bSize.y * 0.40;
        const handMaxY = bMin.y + bSize.y * 0.592;
        const handPlanes = [
          { normal: new THREE.Vector3(1, 0, 0), d: handCutX },
          { normal: new THREE.Vector3(0, 1, 0), d: handMinY },
          { normal: new THREE.Vector3(0, -1, 0), d: -handMaxY }, // Index 2: clean flat wrist cuff plane!
        ];
        const handGeo = extractClippedSkinSubregion(skinModel, handPlanes, 2);
        if (handGeo) {
          const handMesh = new THREE.Mesh(handGeo, asianSkinMat);
          handMesh.userData.anatomyLabel = 'Real NIH Visible Human CT 3D Hand (Warm Asian Skin Tone · All 5 Real Fingers & Fingernails!)';
          const hWrap = new THREE.Group();
          hWrap.add(handMesh);
          // Rotate real hand upright (fingers pointing +Y, dorsal side facing camera!)
          hWrap.rotation.set(0.08, Math.PI * 0.94, Math.PI * 0.88);
          hWrap.updateMatrixWorld(true);
          const hb = new THREE.Box3().setFromObject(hWrap);
          const hs = new THREE.Vector3();
          hb.getSize(hs);
          const hSc = 2.38 / Math.max(hs.x, hs.y, hs.z, 0.001);
          hWrap.scale.setScalar(hSc);
          hWrap.updateMatrixWorld(true);
          const hPost = new THREE.Box3().setFromObject(hWrap);
          const hCent = new THREE.Vector3();
          hPost.getCenter(hCent);
          hWrap.position.sub(hCent);
          handSurfaceGroup.add(hWrap);

          // AUTO-LOCK 5 PHOTOREALISTIC GLOSSY FINGERNAILS ONTO ALL 5 REAL NIH CT FINGERTIPS (USING NORMALIZED 0..1 HAND BBOX!)
          handSurfaceGroup.updateMatrixWorld(true);
          const posAttr = handGeo.attributes.position;
          const worldMat = handMesh.matrixWorld;
          const invGroupMat = new THREE.Matrix4().copy(handSurfaceGroup.matrixWorld).invert();
          const localMat = new THREE.Matrix4().multiplyMatrices(invGroupMat, worldMat);
          const tmpV = new THREE.Vector3();

          // Compute exact local bounding box of the upright centered real NIH CT Hand!
          const handBoxLocal = new THREE.Box3();
          for (let i = 0; i < posAttr.count; i++) {
            tmpV.fromBufferAttribute(posAttr, i).applyMatrix4(localMat);
            handBoxLocal.expandByPoint(tmpV);
          }
          const hMin = handBoxLocal.min;
          const hSpan = new THREE.Vector3().subVectors(handBoxLocal.max, handBoxLocal.min);

          // Exact normalized [0..1] finger sectors (Pinky, Ring, Middle, Index) + Thumb sector — guaranteed to catch ALL 5 fingers!
          const fingerBands = [
            { name: 'Pinky Fingernail',  nxMin: 0.02, nxMax: 0.26, nyMin: 0.54, w: 0.088, l: 0.128, roll:  0.14 },
            { name: 'Ring Fingernail',   nxMin: 0.26, nxMax: 0.48, nyMin: 0.72, w: 0.102, l: 0.148, roll:  0.04 },
            { name: 'Middle Fingernail', nxMin: 0.48, nxMax: 0.68, nyMin: 0.74, w: 0.108, l: 0.155, roll: -0.14 },
            { name: 'Index Fingernail',  nxMin: 0.68, nxMax: 0.92, nyMin: 0.56, w: 0.104, l: 0.150, roll: -0.34 },
          ];
          const peaks = fingerBands.map(() => null);
          let thumbPeak = null;

          for (let i = 0; i < posAttr.count; i++) {
            tmpV.fromBufferAttribute(posAttr, i).applyMatrix4(localMat);
            const nx = (tmpV.x - hMin.x) / hSpan.x;
            const ny = (tmpV.y - hMin.y) / hSpan.y;
            for (let b = 0; b < fingerBands.length; b++) {
              const bd = fingerBands[b];
              if (nx >= bd.nxMin && nx < bd.nxMax && ny > bd.nyMin) {
                // Score along finger axis (for Index leaning right, combine y + x slightly!)
                const score = b === 3 ? (tmpV.y * 0.85 + tmpV.x * 0.52) : tmpV.y;
                if (!peaks[b] || score > peaks[b].score) peaks[b] = { pt: tmpV.clone(), score };
              }
            }
            if (nx > 0.78 && ny > 0.24 && ny < 0.54) {
              const tScore = tmpV.x * 0.85 + tmpV.y * 0.52;
              if (!thumbPeak || tScore > thumbPeak.score) thumbPeak = { pt: tmpV.clone(), score: tScore };
            }
          }

          const palmCenter = new THREE.Vector3(hMin.x + hSpan.x * 0.48, hMin.y + hSpan.y * 0.42, 0);
          const raycaster = new THREE.Raycaster();
          const placeNailAt = (peakObj, w, l, roll, label, stepBack = 0.085) => {
            if (!peakObj) return;
            const tipLocal = peakObj.pt;
            // Step slightly back from exact fingertip along the finger axis toward palm center so nail sits squarely on distal phalanx!
            const fingerDir = new THREE.Vector3(tipLocal.x - palmCenter.x, tipLocal.y - palmCenter.y, 0).normalize();
            const probeLocal = new THREE.Vector3(
              tipLocal.x - fingerDir.x * stepBack,
              tipLocal.y - fingerDir.y * stepBack,
              1.6
            );
            const probeWorld = probeLocal.clone().applyMatrix4(handSurfaceGroup.matrixWorld);
            const dirWorld = new THREE.Vector3(0, 0, -1).transformDirection(handSurfaceGroup.matrixWorld).normalize();
            raycaster.set(probeWorld, dirWorld);
            const hits = raycaster.intersectObject(handMesh, false);
            if (!hits.length) return;
            const hit = hits[0];
            const hitLocal = hit.point.clone().applyMatrix4(invGroupMat);
            // Smooth camera-facing dorsal normal blended with local face normal so nail never tilts sideways!
            const rawN = hit.face
              ? hit.face.normal.clone().transformDirection(localMat).normalize()
              : new THREE.Vector3(0, 0, 1);
            if (rawN.z < 0) rawN.negate();
            const yAxis = rawN.lerp(new THREE.Vector3(0, 0, 1), 0.45).normalize();

            const nail = buildSurfaceNailOverlay(w, l, w * 0.14, false, null);
            nail.userData.anatomyLabel = `${label} (Hard α-Keratin · Lunula & Free Edge)`;
            // Align nail longitudinal axis (+Z) directly along fingerDir (or refined roll)!
            const zApprox = new THREE.Vector3(Math.sin(-roll), Math.cos(-roll), 0).normalize();
            const xAxis = new THREE.Vector3().crossVectors(yAxis, zApprox).normalize();
            const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
            const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
            nail.quaternion.setFromRotationMatrix(basis);
            nail.position.copy(hitLocal).addScaledVector(yAxis, 0.010);
            handSurfaceGroup.add(nail);
          };

          fingerBands.forEach((bd, idx) => {
            placeNailAt(peaks[idx], bd.w, bd.l, bd.roll, bd.name, 0.088);
          });
          placeNailAt(thumbPeak, 0.118, 0.150, -0.78, 'Thumb Fingernail', 0.082);
        }
      })
      .catch(() => {});
  };

  addPin(nailGroup, 'Nail Plate · Lunula · Free Edge (Hard α-Keratin)', [-1.22, 1.24, 0.18], '#ec4899', 'Hard α-keratin plate resting on the vascular Nail Bed! Pale crescent Lunula marks the distal edge of the Nail Matrix; Hyponychium seals under the Free Edge.');
  addPin(nailGroup, 'Nail Matrix · Dermis · Digital Vessels & Nerves', [-1.96, 0.12, 0.18], '#ef4444', 'Nail Matrix stem cells divide continuously (~3 mm/mo fingernails, ~1 mm/mo toenails). Dense digital capillaries allow bedside Capillary Refill (<2s) & pulse oximetry!');
  addPin(nailGroup, 'Distal Phalanx Bone (Trabecular Core) & Pulp', [-1.22, -1.04, 0.18], '#d97706', 'Nail bed adheres directly to the Distal Phalanx periosteum! Look for Finger Clubbing (loss of Lovibond angle) in chronic hypoxia/lung disease & Koilonychia in Iron Deficiency!');
  addPin(nailGroup, 'Real NIH CT Hand & 5-Toe Forefoot (Asian Skin Tone)', [1.18, 1.24, 0.18], '#0284c7', 'Real NIH Visible Human CT 3D Hand with 5 dorsal fingernails + organic 5-toe Asian-skin Forefoot with recessed keratin toenails! Rotate 360° & toggle Hand / Foot below.');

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
    if (root.visible && nailGroup.visible && !nihSkinStarted) {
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
