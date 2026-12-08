import * as THREE from 'three';

/**
 * Doctor-Grade Anatomically Sculpted Parametric 3D Mesh Builders (Verified Outward CCW Normals)
 *  - Realistic overhanging oblique Corona Glandis with recessed Coronal Sulcus (Neck)
 *  - Bilateral ventral glans lobes flanking the ventral Frenular Groove
 *  - Carved recessed vertical External Urethral Meatus slit (zero protruding nubs!)
 *  - Sculpted triangular elastic Ventral Frenulum web connecting ventral glans to inner prepuce
 *  - Double-layered Prepuce (Outer Cutaneous Lamina + Inner Pink Mucosal Lamina) with ventral tenting
 *  - Bilobed 2-Testicle Scrotum with midline Scrotal Raphe & natural left-lower asymmetry
 */

/**
 * Builds an anatomically sculpted Glans Penis along -Y (Coronal Sulcus/Neck at y = 0, Apex at y = -length).
 * Dorsal = +Z, Ventral = -Z. Features overhanging oblique corona, ventral glans lobes,
 * ventral frenular groove, and a carved recessed vertical External Urethral Meatus slit!
 */
export function createAnatomicalGlansGeometry({
  baseRadius = 0.245,
  coronaRadius = 0.298,
  length = 0.64,
  meatalStenosis = false,
  radialSegs = 64,
  heightSegs = 46,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = neck/coronal sulcus, 1 = distal apex
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta); // +1 Dorsal (+Z), -1 Ventral (-Z)
      const cosT = Math.cos(theta);

      const dorsalFactor = (sinT + 1) * 0.5;
      const ventralFactor = 1 - dorsalFactor;
      const ventralMidline = Math.exp(-Math.pow(cosT / 0.26, 2)) * Math.max(0, -sinT);

      // Authentic bell/acorn silhouette: recessed sulcus -> prominent overhanging rounded corona -> smooth dome
      let rProfile;
      if (v < 0.14) {
        // Recessed coronal sulcus flaring rapidly outward to overhanging corona rim
        const t = v / 0.14;
        const smooth = t * t * (3 - 2 * t);
        const coronaPeak = THREE.MathUtils.lerp(baseRadius * 1.02, coronaRadius, 0.22 + dorsalFactor * 0.78);
        rProfile = THREE.MathUtils.lerp(baseRadius * 0.92, coronaPeak, smooth);
      } else if (v < 0.34) {
        // Rounded overhanging corona ridge curving smoothly onto glans body
        const t = (v - 0.14) / 0.20;
        const coronaPeak = THREE.MathUtils.lerp(baseRadius * 1.02, coronaRadius, 0.22 + dorsalFactor * 0.78);
        const bodyR = baseRadius * 1.05;
        rProfile = THREE.MathUtils.lerp(coronaPeak, bodyR, t * t * (3 - 2 * t));
      } else {
        // Smooth full anatomical glans dome closing cleanly at apex
        const t = (v - 0.34) / 0.66;
        const dome = Math.cos(t * Math.PI * 0.5);
        rProfile = v === 1 ? 0.001 : baseRadius * 1.05 * Math.pow(Math.max(0.0001, dome), 0.66);
      }

      // Authentic ventral glans anatomy: gentle bilateral rounded lobes flanking the ventral frenular groove
      const ventralGroove = Math.exp(-Math.pow((v - 0.34) / 0.32, 2)) * ventralMidline;
      const ventralLobes = Math.exp(-Math.pow((v - 0.38) / 0.28, 2)) * Math.max(0, -sinT) * Math.exp(-Math.pow((Math.abs(cosT) - 0.45) / 0.35, 2));
      rProfile *= 1 - ventralGroove * 0.12 + ventralLobes * 0.045;

      // Carved recessed vertical External Urethral Meatus slit at the slightly-ventral tip!
      const slitLen = meatalStenosis ? 0.045 : 0.11;
      const slitMask = Math.exp(-Math.pow((v - 0.92) / slitLen, 2)) * Math.exp(-Math.pow(cosT / 0.16, 2)) * (0.35 + 0.65 * ventralFactor);
      const meatusDepth = slitMask * (meatalStenosis ? 0.014 : 0.028);

      const rx = Math.max(0.001, rProfile * 1.03 - meatusDepth * 0.35);
      const rz = Math.max(0.001, rProfile * 0.94 - meatusDepth);

      // Authentic oblique anatomical slant of corona glandis (dorsal sits proximal, ventral slopes distally)
      const coronaSlant = (1 - v) * (dorsalFactor - 0.5) * 0.14 * length;
      const y = -v * length + coronaSlant + slitMask * 0.012;
      const zShift = -Math.pow(v, 2.0) * 0.025 * length;

      positions.push(cosT * rx, y, sinT * rz + zShift);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * (radialSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radialSegs + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomically realistic Penile Shaft along Y (yTop -> yBot) with:
 *  - Subtle dorsal bilobed corpora cavernosa contour + ventral corpus spongiosum & median penile raphe
 *  - Gentle natural anatomical curvature + optional organic circumferential loose skin folds
 */
export function createAnatomicalShaftGeometry({
  topRadius = 0.282,
  botRadius = 0.244,
  yTop = 0.42,
  yBot = -0.32,
  capTop = true,
  looseFolds = 0.0,
  radialSegs = 56,
  heightSegs = 40,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    let y = THREE.MathUtils.lerp(yTop, yBot, v);
    let baseR = THREE.MathUtils.lerp(topRadius, botRadius, Math.pow(v, 0.85));

    if (capTop && v < 0.12) {
      const t = v / 0.12;
      baseR *= Math.sin(t * Math.PI * 0.5);
      y = yTop + (1 - t) * 0.04;
    }

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Paired dorsal corpora cavernosa fullness + distinct ventral corpus spongiosum ridge + fine median raphe
      const ventralRaphe = Math.exp(-Math.pow(cosT / 0.12, 2)) * Math.max(0, -sinT) * 0.014;
      const bilobed = 1 + 0.032 * Math.cos(2 * theta) + 0.025 * Math.max(0, -sinT) + ventralRaphe;

      const foldMask = Math.sin(v * Math.PI);
      const looseRipple =
        looseFolds > 0.01
          ? looseFolds * 0.040 * foldMask * (0.5 + 0.5 * Math.sin(v * Math.PI * 8 + Math.cos(theta) * 0.45))
          : 0.004 * Math.sin(v * Math.PI * 5);
      const ripple = 1 + looseRipple;

      const rx = baseR * bilobed * ripple * 1.03;
      const rz = baseR * bilobed * ripple * 0.94;
      positions.push(cosT * rx, y, sinT * rz);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * (radialSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radialSegs + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic Double-Layered Prepuce (Foreskin) with optional Ventral Tenting
 * (simulating clinical examination where the doctor gently lifts the ventral foreskin to inspect the Frenulum!).
 */
export function createAnatomicalPrepuceGeometry({
  shaftRadius = 0.256,
  glansMaxRadius = 0.348,
  glansLength = 0.62,
  retraction = 0.0,
  apertureFactor = 1.0,
  ventralTent = 0.0, // 0..1 lifts ventral (-Z) prepuce rim outward to expose triangular Frenulum web!
  radialSegs = 56,
  heightSegs = 40,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  const overhang = THREE.MathUtils.lerp(glansLength * 1.12, 0.16, retraction);

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const dorsalFactor = (sinT + 1) * 0.5;
      const ventralPullMask = Math.exp(-Math.pow(cosT / 0.55, 2)) * Math.max(0, -sinT);

      let y;
      let r;
      if (v <= 0.82) {
        const t = v / 0.82;
        const slant = (dorsalFactor - 0.5) * 0.05 * (1 - retraction * 0.5);
        y = 0.03 + retraction * 0.15 - t * overhang + slant;

        const drape = Math.sin(t * Math.PI);
        const tipRadius = THREE.MathUtils.lerp(
          Math.max(0.052, shaftRadius * 0.36 * apertureFactor),
          shaftRadius * 1.06,
          retraction
        );
        const softRoll = retraction * 0.025 * Math.sin(t * Math.PI) * (0.7 + 0.3 * Math.sin(t * Math.PI * 3));
        r =
          THREE.MathUtils.lerp(shaftRadius * 1.005, tipRadius, Math.pow(t, 1.3)) +
          drape * (glansMaxRadius - shaftRadius) * (1 - retraction * 0.65) +
          softRoll;

        // Ventral clinical examination tenting (pulls ventral foreskin lip gently outward & distally like exam photo!)
        if (ventralTent > 0.01) {
          const tentProfile = Math.pow(t, 1.4) * ventralPullMask * ventralTent;
          r += tentProfile * 0.22;
          y -= tentProfile * 0.18;
        }

        const pucker = Math.pow(t, 3.2) * (1 - retraction) * (1 - ventralTent) * 0.008 * Math.cos(theta * 6);
        r += pucker;
      } else {
        // Inner mucosal rolled rim returning smoothly into the preputial cavity
        const t = (v - 0.82) / 0.18;
        const slant = (dorsalFactor - 0.5) * 0.05 * (1 - retraction * 0.5);
        let tipY = 0.03 + retraction * 0.15 - overhang + slant;
        let tipRadius = THREE.MathUtils.lerp(
          Math.max(0.052, shaftRadius * 0.36 * apertureFactor),
          shaftRadius * 1.06,
          retraction
        );
        if (ventralTent > 0.01) {
          tipRadius += ventralPullMask * ventralTent * 0.22;
          tipY -= ventralPullMask * ventralTent * 0.18;
        }
        y = tipY + t * 0.095;
        r = Math.max(0.038, tipRadius - t * 0.038);
      }

      positions.push(cosT * r * 1.02, y, sinT * r * 0.95);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * (radialSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radialSegs + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic, organically flared & tapered Ventral Frenulum mucosal membrane!
 * Mathematically anchored strictly between:
 *   1) Ventral glans midline (from Coronal Sulcus to right beneath the External Urethral Meatus)
 *   2) The EXACT inner mucosal lip of the ventral foreskin (lipY, lipR) —
 * so it NEVER pokes or stabs through the outer cutaneous foreskin skin at any lift/retraction angle!
 */
export function createAnatomicalFrenulumGeometry({
  glansRadius = 0.242,
  glansLength = 0.62,
  retraction = 0.62,
  ventralTent = 0.0,
  shaftRadius = 0.288,
} = {}) {
  // Compute exact ventral (-Z) inner foreskin lip coordinates matching createAnatomicalPrepuceGeometry!
  const overhang = THREE.MathUtils.lerp(glansLength * 1.12, 0.16, retraction);
  const slant = -0.5 * 0.05 * (1 - retraction * 0.5);
  const lipY = 0.03 + retraction * 0.15 - overhang + slant - ventralTent * 0.18;
  const lipR =
    THREE.MathUtils.lerp(Math.max(0.052, shaftRadius * 0.36), shaftRadius * 1.06, retraction) +
    ventralTent * 0.22;

  // Inner lip point tucked strictly INSIDE the inner mucosal fold (zero protrusion through outer skin!)
  const rimZ = -(lipR * 0.95 - 0.022);
  const rimY = lipY + 0.025;

  // Glans ventral attachment curve points (from coronal sulcus down to just below urethral meatus)
  const pTop = new THREE.Vector3(0, Math.min(-0.04, rimY + 0.06), -glansRadius * 0.84);
  const pMid = new THREE.Vector3(0, -glansLength * 0.42, -glansRadius * 0.82);
  const pMeatus = new THREE.Vector3(0, -glansLength * 0.78, -glansRadius * 0.48);
  const pRim = new THREE.Vector3(0, rimY, rimZ);

  // Smooth parametric organic membrane surface (u = 0..1 along glans-to-rim, v = 0..1 along length)
  const uSegs = 16;
  const vSegs = 20;
  const positions = [];
  const uvs = [];
  const indices = [];

  // Build closed double-sided smooth organic web (left face + right face stitched along delicate rounded free margin!)
  const buildHalf = (sideSign) => {
    const baseIdx = positions.length / 3;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = proximal sulcus, 1 = distal meatus
      // Point along glans ventral midline curve
      const gx = 0;
      const gy = (1 - v) * (1 - v) * pTop.y + 2 * (1 - v) * v * pMid.y + v * v * pMeatus.y;
      const gz = (1 - v) * (1 - v) * pTop.z + 2 * (1 - v) * v * pMid.z + v * v * pMeatus.z;

      // Corresponding point along taut concave free margin from inner foreskin rim to meatus
      // At v = 0 -> rim apex; at v = 1 -> merges smoothly into meatus!
      const tEdge = v;
      const ctrlY = (pRim.y + pMeatus.y) * 0.52;
      const ctrlZ = (pRim.z + pMeatus.z) * 0.46;
      const ex = 0;
      const ey = (1 - tEdge) * (1 - tEdge) * pRim.y + 2 * (1 - tEdge) * tEdge * ctrlY + tEdge * tEdge * pMeatus.y;
      const ez = (1 - tEdge) * (1 - tEdge) * pRim.z + 2 * (1 - tEdge) * tEdge * ctrlZ + tEdge * tEdge * pMeatus.z;

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs; // 0 = attached to glans, 1 = free delicate ventral edge
        const py = THREE.MathUtils.lerp(gy, ey, u);
        const pz = THREE.MathUtils.lerp(gz, ez, u);

        // Organic mucosal thickness: flares gently where it merges into glans & rim, tapers thin along free edge!
        const rootFlare = Math.pow(1 - u, 2.2) * 0.036;
        const rimFlare = Math.pow(1 - v, 2.5) * u * 0.024;
        const freeTip = Math.sin(u * Math.PI) * (1 - v * 0.7) * 0.008;
        const halfThick = (0.005 + rootFlare + rimFlare + freeTip) * (1 - Math.pow(v, 3.0) * 0.75);
        const px = sideSign * (u === 1 ? 0.002 * sideSign : halfThick);

        positions.push(px, py, pz);
        uvs.push(u, v);
      }
    }

    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = baseIdx + iv * (uSegs + 1) + iu;
        const b = a + 1;
        const c = a + (uSegs + 1);
        const d = c + 1;
        if (sideSign > 0) {
          indices.push(a, c, b, b, c, d);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
    }
  };

  buildHalf(1);
  buildHalf(-1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomically authentic Bilobed Scrotum showing TWO distinct Left & Right
 * testicular contours separated by a natural midline Scrotal Raphe groove (Left slightly lower!).
 */
export function createAnatomicalScrotumGeometry({
  width = 0.58,
  height = 0.96,
  depth = 0.38,
  radialSegs = 52,
  heightSegs = 36,
} = {}) {
  const geo = new THREE.SphereGeometry(1, radialSegs, heightSegs);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const pouchWidth = y < 0.1 ? 1.0 + Math.abs(Math.min(0, y)) * 0.22 : 1.0 - y * 0.28;
    const absX = Math.abs(x);
    const midlineCleft = Math.exp(-Math.pow(absX / 0.24, 2)) * (y < 0.25 ? 0.26 : 0.06);
    const bilateralBulge = Math.exp(-Math.pow((absX - 0.52) / 0.38, 2)) * (y < 0.15 ? 0.16 : 0.04);
    const leftDrop = x > 0 ? -0.065 * Math.min(1, absX * 2.0) * (y < 0.2 ? 1 : 0.2) : 0;
    const rugae = Math.sin(y * 24 + x * 3.5) * 0.008 * (1 - Math.abs(y) * 0.45);

    x = x * width * pouchWidth;
    y = y * (height * 0.5) + leftDrop + midlineCleft * 0.08 * (y < 0 ? 1 : 0);
    z = z * depth * (1 + bilateralBulge - midlineCleft) + rugae;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}
