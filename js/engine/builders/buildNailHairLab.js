import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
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
 * Helper: Build a 100% SEAMLESS SINGLE-MESH 5-Toe Asian-Skin Forefoot using MarchingCubes + Smooth-Union SDF (smin)!
 * ZERO separate overlapping toe/forefoot meshes, ZERO intersection creases, organic smooth interdigital toe webs,
 * crisp flat rear studio cut, and 5 photorealistic toenails analytically projected onto the exact SDF dorsal surface!
 */
function buildOrganicFiveToeFoot(skinMat, onLabel) {
  const foot = new THREE.Group();

  // Polynomial smooth-minimum (organic skin webbing) & smooth-maximum (clean rounded studio cut)
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  const smax = (a, b, k) => -smin(-a, -b, k);

  // Tapered capsule SDF in 3D (oval cross-section via vertical ySquash)
  const sdToeCapsule = (px, py, pz, ax, ay, az, bx, by, bz, rA, rB, ySquash = 1.16) => {
    const pax = px - ax, pay = (py - ay) * ySquash, paz = pz - az;
    const bax = bx - ax, bay = (by - ay) * ySquash, baz = bz - az;
    const baLenSq = bax * bax + bay * bay + baz * baz;
    const h = Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / baLenSq));
    const dx = pax - bax * h;
    const dy = pay - bay * h;
    const dz = paz - baz * h;
    const r = rA + (rB - rA) * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
  };

  // 5 Anatomical Toes (Hallux -> 5th Little Toe) cleanly separated with realistic Asian-foot graduation & snug per-toe nail sizing!
  const toeDefs = [
    // { label, a:[x,y,z], b:[x,y,z], rA, rB, nw, nl, tNail, yaw }
    { label: 'Hallux (1st Big Toe) & Toenail', a: [-0.41, 0.00, 0.06], b: [-0.43, -0.014, 0.62], rA: 0.132, rB: 0.136, nw: 0.184, nl: 0.184, tNail: 0.78, yaw: -0.03 },
    { label: '2nd Toe & Toenail',              a: [-0.14, 0.00, 0.06], b: [-0.15, -0.014, 0.56], rA: 0.084, rB: 0.086, nw: 0.106, nl: 0.128, tNail: 0.77, yaw:  0.00 },
    { label: '3rd Toe & Toenail',              a: [ 0.08, 0.00, 0.02], b: [ 0.09, -0.015, 0.49], rA: 0.078, rB: 0.079, nw: 0.094, nl: 0.114, tNail: 0.76, yaw:  0.03 },
    { label: '4th Toe & Toenail',              a: [ 0.28, -0.004, -0.04], b: [ 0.30, -0.016, 0.38], rA: 0.072, rB: 0.072, nw: 0.074, nl: 0.088, tNail: 0.73, yaw:  0.06 },
    { label: '5th (Little) Toe & Toenail',     a: [ 0.45, -0.008, -0.12], b: [ 0.48, -0.018, 0.24], rA: 0.064, rB: 0.063, nw: 0.056, nl: 0.066, tNail: 0.69, yaw:  0.10 },
  ];

  // Unified Seamless Forefoot + 5 Toes SDF (negative = inside solid foot, positive = outside air)
  const evalFootSDF = (x, y, z) => {
    // 1. Sleek anatomical forefoot & midfoot dorsum (z from -0.60 rear cuff to diagonal metatarsal arch ~+0.18)
    const tZ = Math.max(0, Math.min(1, (z + 0.60) / 0.78));
    // Half-width gently widens from ankle/midfoot cuff toward ball of foot, matching Hallux (-0.54) to 5th Toe (+0.52)
    const halfW = 0.46 + Math.sin(tZ * Math.PI * 0.85) * 0.09;
    const centerX = -0.01;
    // Diagonal metatarsal front line (medial Hallux extends forward, lateral pinky curves naturally back!)
    const zFront = 0.14 - x * 0.26 - Math.max(0, x) * 0.14;
    const zBack = -0.58;
    const zCenter = 0.5 * (zFront + zBack);
    const zHalf = 0.5 * (zFront - zBack);

    // Smooth dorsal instep slope (higher at rear cuff, sloping seamlessly flush to exact toe dorsal height at metatarsals!)
    const yTop = 0.20 * (1 - 0.44 * Math.pow(tZ, 0.85)) - x * 0.030;
    const yBot = -0.105;
    const yCenter = 0.5 * (yTop + yBot);
    const yHalf = 0.5 * (yTop - yBot);

    // Rounded box SDF for organic forefoot body
    const rx = Math.max(0, Math.abs(x - centerX) - (halfW - 0.085));
    const ry = Math.max(0, Math.abs(y - yCenter) - Math.max(0.01, yHalf - 0.075));
    const rz = Math.max(0, Math.abs(z - zCenter) - Math.max(0.01, zHalf - 0.085));
    const outD = Math.sqrt(rx * rx + ry * ry + rz * rz);
    const inD = Math.min(
      Math.max(
        Math.abs(x - centerX) - (halfW - 0.085),
        Math.abs(y - yCenter) - Math.max(0.01, yHalf - 0.075),
        Math.abs(z - zCenter) - Math.max(0.01, zHalf - 0.085)
      ),
      0
    );
    let dFore = outD + inD - 0.082;

    // 2. Evaluate all 5 anatomical toes (tiny k=0.012 keeps toes crisply separated!)
    let dToes = 1e6;
    for (let i = 0; i < toeDefs.length; i++) {
      const td = toeDefs[i];
      const dt = sdToeCapsule(
        x, y, z,
        td.a[0], td.a[1], td.a[2],
        td.b[0], td.b[1], td.b[2],
        td.rA, td.rB, 1.18
      );
      dToes = i === 0 ? dt : smin(dToes, dt, 0.012);
    }

    // 3. SEAMLESS ORGANIC BLEND (smin k=0.068) creates real smooth interdigital webbing with ZERO overlap seams!
    let d = smin(dFore, dToes, 0.068);

    // 4. Clean flat studio rear cut at z = -0.56 (smax with tiny bevel k=0.018 for crisp medical model cuff!)
    d = smax(d, -0.56 - z, 0.018);
    return d;
  };

  // Sample exact seamless SDF into high-resolution MarchingCubes grid (68^3 -> <25 ms, ultra-smooth watertight skin!)
  const res = 68;
  const mc = new MarchingCubes(res, skinMat, false, false, 180000);
  mc.isolation = 0;
  mc.position.set(0, 0, 0);
  mc.scale.set(1, 1, 1);

  const field = mc.field;
  const invRes = 2 / (res - 1);
  let ptr = 0;
  for (let iz = 0; iz < res; iz++) {
    const z = iz * invRes - 1;
    for (let iy = 0; iy < res; iy++) {
      const y = iy * invRes - 1;
      for (let ix = 0; ix < res; ix++) {
        const x = ix * invRes - 1;
        // Keep outer 1-voxel shell negative so the isosurface is 100% closed & watertight
        if (ix === 0 || iy === 0 || iz === 0 || ix === res - 1 || iy === res - 1 || iz === res - 1) {
          field[ptr++] = -0.5;
        } else {
          field[ptr++] = -evalFootSDF(x, y, z);
        }
      }
    }
  }
  mc.update();
  mc.userData.anatomyLabel = onLabel || 'Seamless Sculpted 5-Toe Forefoot & Toenails (Warm Asian Skin Tone)';
  foot.add(mc);

  // Analytically project each of the 5 photorealistic toenails directly onto the exact SDF dorsal toe surface!
  const eps = 0.004;
  toeDefs.forEach((td, idx) => {
    // Center of distal nailbed along each toe (well inside rounded distal toe pulp — zero lateral or distal overhang!)
    const tNail = td.tNail || 0.76;
    const xShift = idx === 4 ? -0.016 : idx === 3 ? -0.006 : 0;
    const nx = td.a[0] + (td.b[0] - td.a[0]) * tNail + xShift;
    const nz = td.a[2] + (td.b[2] - td.a[2]) * tNail;

    // March down from dorsal air (y = +0.40) to exact SDF = 0 surface crossing!
    let sy = 0.40;
    for (let step = 0; step < 260; step++) {
      const d = evalFootSDF(nx, sy, nz);
      if (d <= 0) break;
      sy -= Math.max(0.0015, d * 0.65);
    }

    // Exact analytical surface normal strongly stabilized toward dorsal +Y so lateral 4th/5th toenails stay dead-center!
    const gx = evalFootSDF(nx + eps, sy, nz) - evalFootSDF(nx - eps, sy, nz);
    const gy = evalFootSDF(nx, sy + eps, nz) - evalFootSDF(nx, sy - eps, nz);
    const gz = evalFootSDF(nx, sy, nz + eps) - evalFootSDF(nx, sy, nz - eps);
    const yAxis = new THREE.Vector3(gx, gy, gz).normalize().lerp(new THREE.Vector3(0, 1, 0), 0.72).normalize();

    // Toe forward direction (+Z axis of nail)
    const zApprox = new THREE.Vector3(td.b[0] - td.a[0], 0, td.b[2] - td.a[2]).normalize();
    const xAxis = new THREE.Vector3().crossVectors(yAxis, zApprox).normalize();
    const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
    const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);

    const nail = buildSurfaceNailOverlay(td.nw, td.nl, td.rB * 0.28, true, skinMat);
    nail.quaternion.setFromRotationMatrix(basis);
    nail.position.set(nx, sy, nz).addScaledVector(yAxis, -0.007);
    nail.userData.anatomyLabel = `${td.label} (Hard α-Keratin · ~1 mm/month Growth)`;
    foot.add(nail);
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
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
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

          // Exact normalized [0..1] finger sectors (Pinky strictly left of Ring!) + Thumb sector — guaranteed to catch ALL 5 fingers!
          const fingerBands = [
            { name: 'Pinky Fingernail',  nxMin: 0.04, nxMax: 0.19, nyMin: 0.50, w: 0.076, l: 0.114, roll:  0.14 },
            { name: 'Ring Fingernail',   nxMin: 0.22, nxMax: 0.42, nyMin: 0.70, w: 0.094, l: 0.138, roll:  0.04 },
            { name: 'Middle Fingernail', nxMin: 0.44, nxMax: 0.64, nyMin: 0.74, w: 0.100, l: 0.144, roll: -0.14 },
            { name: 'Index Fingernail',  nxMin: 0.66, nxMax: 0.90, nyMin: 0.56, w: 0.096, l: 0.140, roll: -0.34 },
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
            if (nx > 0.78 && ny > 0.26 && ny < 0.56) {
              const tScore = tmpV.x * 0.68 + tmpV.y * 0.73;
              if (!thumbPeak || tScore > thumbPeak.score) thumbPeak = { pt: tmpV.clone(), score: tScore };
            }
          }

          const palmCenter = new THREE.Vector3(hMin.x + hSpan.x * 0.48, hMin.y + hSpan.y * 0.42, 0);
          const raycaster = new THREE.Raycaster();
          const placeNailAt = (peakObj, w, l, roll, label, stepBack = 0.085, customOffset = null) => {
            if (!peakObj) return;
            const tipLocal = peakObj.pt;
            let probeLocal;
            if (customOffset) {
              probeLocal = new THREE.Vector3(tipLocal.x + customOffset[0], tipLocal.y + customOffset[1], 1.6);
            } else {
              const fingerDir = new THREE.Vector3(tipLocal.x - palmCenter.x, tipLocal.y - palmCenter.y, 0).normalize();
              probeLocal = new THREE.Vector3(
                tipLocal.x - fingerDir.x * stepBack,
                tipLocal.y - fingerDir.y * stepBack,
                1.6
              );
            }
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
            const yAxis = rawN.lerp(new THREE.Vector3(0, 0, 1), 0.50).normalize();

            const nail = buildSurfaceNailOverlay(w, l, w * 0.14, false, null);
            nail.userData.anatomyLabel = `${label} (Hard α-Keratin · Lunula & Free Edge)`;
            // Align nail longitudinal axis (+Z) directly along finger axis!
            const zApprox = new THREE.Vector3(Math.sin(-roll), Math.cos(-roll), 0).normalize();
            const xAxis = new THREE.Vector3().crossVectors(yAxis, zApprox).normalize();
            const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
            const basis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
            nail.quaternion.setFromRotationMatrix(basis);
            nail.position.copy(hitLocal).addScaledVector(yAxis, 0.010);
            handSurfaceGroup.add(nail);
          };

          fingerBands.forEach((bd, idx) => {
            const custom = idx === 0 ? [0.008, -0.076] : null;
            placeNailAt(peaks[idx], bd.w, bd.l, bd.roll, bd.name, 0.096, custom);
          });
          // Center Thumb fingernail cleanly INSIDE the dorsal thumb contour (zero right-edge overhang!)
          placeNailAt(thumbPeak, 0.096, 0.126, -0.64, 'Thumb Fingernail', 0.092, [-0.096, -0.012]);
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
