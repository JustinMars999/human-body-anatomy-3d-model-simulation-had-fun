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

      // Authentic ventral glans anatomy: prominent bilateral rounded coronal wings sweeping into V-shaped ventral frenular notch
      const ventralGroove = Math.exp(-Math.pow((v - 0.28) / 0.26, 2)) * ventralMidline;
      const ventralLobes = Math.exp(-Math.pow((v - 0.30) / 0.26, 2)) * Math.max(0, -sinT) * Math.exp(-Math.pow((Math.abs(cosT) - 0.46) / 0.34, 2));
      rProfile *= 1 - ventralGroove * 0.15 + ventralLobes * 0.06;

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
  ventralTent = 0.0, // 0..1 ventral frenular V-tether tension when retracted
  corrugatedFolds = false, // true for clinical retracted foreskin exam (soft gathered circumferential folds behind corona)
  baseY = 0.03, // proximal attachment y (increase e.g. 0.16 to blend seamlessly with proximal shaft skin!)
  tractionExt = 0.0, // surgical distal traction extension (for Forceps-Guided / Gomco / Plastibell)
  dorsalSlit = 0.0, // 0..1 opens 12 o'clock dorsal V-slit (for WHO Dorsal Slit method!)
  cinchT = null, // optional 0..1 longitudinal position of ligature / clamp groove cinch
  cinchDepth = 0.0, // inward radial cinch depth at cinchT (hugs Plastibell tie / Forceps jaws cleanly!)
  radialSegs = 56,
  heightSegs = 44,
} = {}) {
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  const extraProx = Math.max(0, baseY - 0.03);
  const overhang = corrugatedFolds
    ? THREE.MathUtils.lerp(glansLength * 0.72, 0.02, retraction)
    : THREE.MathUtils.lerp(glansLength * 1.16, 0.16, retraction) + extraProx + tractionExt;

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const dorsalFactor = (sinT + 1) * 0.5;
      const dorsalMidline = Math.exp(-Math.pow(cosT / 0.36, 2)) * Math.max(0, sinT);
      const ventralMidline = Math.exp(-Math.pow(cosT / 0.34, 2)) * Math.max(0, -sinT);
      const ventralWide = Math.exp(-Math.pow(cosT / 0.65, 2)) * Math.max(0, -sinT);

      let y;
      let r;
      if (corrugatedFolds) {
        // Clinical retracted foreskin collar: soft overlapping circumferential skin folds gathered cleanly behind the corona,
        // with natural V-shaped ventral convergence where the frenulum tethers the inner foreskin at 6 o'clock!
        const topY = 0.34 + retraction * 0.14;
        const botY = 0.06 + retraction * 0.04 - overhang;
        const slant = (dorsalFactor - 0.5) * 0.06;
        // Ventral frenular V-pull: midline inner edge gently tethered distally toward the glans V-notch
        const vPull = ventralMidline * (0.045 + ventralTent * 0.065) * Math.pow(v, 1.35);
        y = THREE.MathUtils.lerp(topY, botY, v) + slant - vPull;

        const baseR = THREE.MathUtils.lerp(shaftRadius * 1.005, shaftRadius * 1.05, Math.sin(v * Math.PI));
        // 4–5 authentic corrugated circumferential skin folds strongest when retracted behind the corona
        const foldStrength = (0.35 + retraction * 0.65) * Math.sin(v * Math.PI);
        const corrugation =
          Math.sin(v * Math.PI * 7.5 + ventralWide * 1.2) * 0.017 * foldStrength +
          Math.sin(v * Math.PI * 3.5) * 0.012 * foldStrength;
        // Slight outward roll of gathered collar + tapered distal inner rim hugging sulcus cleanly
        const collarBulge = Math.sin(v * Math.PI) * (0.022 + retraction * 0.018);
        const rimTuck = v > 0.88 ? -((v - 0.88) / 0.12) * 0.022 : 0;
        const drapeOverGlans = (1 - retraction) * Math.sin(v * Math.PI) * (glansMaxRadius - shaftRadius) * 0.65;

        r = Math.max(shaftRadius * 0.92, baseR + collarBulge + corrugation + drapeOverGlans + rimTuck);
      } else if (v <= 0.82) {
        const t = v / 0.82;
        const slant = (dorsalFactor - 0.5) * 0.05 * (1 - retraction * 0.5);
        const slitRetract = dorsalSlit > 0.01 ? dorsalMidline * dorsalSlit * 0.56 * Math.pow(t, 1.2) : 0;
        y = baseY + retraction * 0.15 - t * overhang + slant + slitRetract;

        const drape = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.72);
        const tipRadius = THREE.MathUtils.lerp(
          Math.max(0.052, shaftRadius * 0.36 * apertureFactor),
          shaftRadius * 1.06,
          retraction
        );
        const softRoll = retraction * 0.025 * Math.sin(t * Math.PI) * (0.7 + 0.3 * Math.sin(t * Math.PI * 3));
        // Smooth organic envelope over glans (full clearance all the way past distal glans dome -> ZERO pink bleed-through!)
        const glansEnvelope = tractionExt > 0.01
          ? Math.exp(-Math.pow((t - 0.38) / 0.28, 2)) * (glansMaxRadius - shaftRadius)
          : drape * (glansMaxRadius - shaftRadius) * (1 - retraction * 0.65);

        r = THREE.MathUtils.lerp(shaftRadius * 1.002, tipRadius, Math.pow(t, 1.85)) + glansEnvelope + softRoll;

        // Optional surgical cinch groove (e.g. Plastibell silk tie groove or Forceps-Guided pinched jaw plane)
        if (cinchT !== null && cinchDepth > 0.001) {
          const cinchMask = Math.exp(-Math.pow((t - cinchT) / 0.085, 2));
          r = Math.max(0.06, r - cinchMask * cinchDepth);
        }

        if (dorsalSlit > 0.01) {
          r += dorsalMidline * dorsalSlit * 0.045 * Math.pow(t, 1.1);
        }

        if (ventralTent > 0.01) {
          const tentProfile = Math.pow(t, 1.4) * ventralWide * ventralTent;
          r += tentProfile * 0.06;
          y -= tentProfile * 0.06;
        }

        const pucker = Math.pow(t, 3.2) * (1 - retraction) * (1 - ventralTent) * (1 - dorsalSlit) * 0.010 * Math.cos(theta * 6);
        r += pucker;
      } else {
        // Inner mucosal rolled rim returning smoothly into the preputial cavity
        const t = (v - 0.82) / 0.18;
        const slant = (dorsalFactor - 0.5) * 0.05 * (1 - retraction * 0.5);
        const slitRetract = dorsalSlit > 0.01 ? dorsalMidline * dorsalSlit * 0.56 : 0;
        let tipY = baseY + retraction * 0.15 - overhang + slant + slitRetract;
        let tipRadius = THREE.MathUtils.lerp(
          Math.max(0.052, shaftRadius * 0.36 * apertureFactor),
          shaftRadius * 1.06,
          retraction
        );
        if (dorsalSlit > 0.01) tipRadius += dorsalMidline * dorsalSlit * 0.045;
        if (ventralTent > 0.01) {
          tipRadius += ventralWide * ventralTent * 0.06;
          tipY -= ventralWide * ventralTent * 0.06;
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
 * Builds a realistic, anatomically continuous Ventral Frenulum (Frenulum Preputii) mucosal tether fold
 * matching clinical urology diagrams:
 *  - Proximal delta flare emerging seamlessly out of the retracted ventral inner foreskin folds behind the corona
 *  - Taut, smoothly rounded midline elastic mucosal ridge bridging the ventral coronal V-notch
 *  - Smooth distal taper inserting flush into the ventral glans midline groove just below the external urethral meatus
 * Zero sharp slab corners, zero z-fighting, zero protrusion through outer foreskin!
 */
export function createAnatomicalFrenulumGeometry({
  glansRadius = 0.275,
  glansLength = 0.72,
  retraction = 0.92,
  ventralTent = 0.85, // 0..1 clinical tension as foreskin retracts
  shaftRadius = 0.282,
} = {}) {
  const uSegs = 22; // Cross-sectional arch from left groove (-X) -> rounded ventral crest -> right groove (+X)
  const vSegs = 28; // Longitudinal path from proximal inner foreskin delta (v=0) -> distal glans insertion (v=1)
  const positions = [];
  const uvs = [];
  const indices = [];

  const tension = THREE.MathUtils.clamp(ventralTent, 0, 1);
  // Proximal anchor starts inside the retracted ventral foreskin fold; distal anchor ends just below the urethral meatus!
  const yStart = 0.16 + retraction * 0.06;
  const yEnd = -glansLength * 0.62;

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = proximal delta on inner foreskin, 1 = distal insertion under meatus
    const y = THREE.MathUtils.lerp(yStart, yEnd, v);

    // Follow exact ventral (-Z) surface contour from retracted inner foreskin -> recessed coronal notch -> ventral glans groove
    let baseZ;
    if (y >= 0.0) {
      // Ventral inner foreskin / proximal shaft surface
      const tProx = THREE.MathUtils.clamp(y / Math.max(0.05, yStart), 0, 1);
      baseZ = -(shaftRadius * (0.93 + 0.05 * Math.sin(tProx * Math.PI)));
    } else {
      // Ventral glans surface dipping cleanly into coronal groove & rising smoothly toward meatus
      const vg = THREE.MathUtils.clamp(-y / glansLength, 0, 1);
      const glansProfile =
        vg < 0.34
          ? THREE.MathUtils.lerp(glansRadius * 0.84, glansRadius * 0.90, vg / 0.34)
          : glansRadius * 0.90 * Math.pow(Math.max(0.05, Math.cos(((vg - 0.34) / 0.66) * Math.PI * 0.5)), 0.66);
      baseZ = -(glansProfile * 0.86);
    }

    // Organic width profile: wide delta flare at proximal foreskin origin -> taut slender cord across coronal V-notch -> fine taper at meatus
    const proximalDelta = Math.pow(1 - v, 2.6) * 0.095;
    const midCord = Math.sin(v * Math.PI) * (0.030 - tension * 0.006);
    const halfWidth = 0.011 + proximalDelta + midCord;

    // Smoothly raised rounded mucosal tether crest: tightest & clearest across coronal V-notch (v = 0.25..0.72), flushing to 0 at both ends!
    const bell = Math.sin(Math.pow(v, 0.88) * Math.PI);
    const notchBridge = Math.exp(-Math.pow((v - 0.44) / 0.24, 2));
    const crestHeight = (0.016 + tension * 0.022) * bell + (0.014 + tension * 0.016) * notchBridge;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs; // 0..1 across width
      const s = u * 2 - 1; // -1..+1
      const x = s * halfWidth;

      // Smooth rounded Gaussian-bell arch across the mucosal ridge (zero sharp corners!)
      const arch = Math.pow(Math.max(0, Math.cos(s * Math.PI * 0.5)), 1.65);
      // Slight lateral curvature hugging the rounded cylindrical shaft/glans radius cleanly
      const cylWrap = (s * s) * halfWidth * 0.42;
      // Subtle flanking ventral tension creases near proximal delta base (just like Picture 3!)
      const sideCrease = Math.sin(Math.abs(s) * Math.PI * 2.0) * Math.pow(1 - v, 2.0) * 0.006;

      const z = baseZ - arch * crestHeight + cylWrap + sideCrease;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      // Outward CCW normals facing -Z (ventral): T_u (+X) x T_v (-Y) = (0, 0, -1)
      indices.push(a, b, c, b, d, c);
    }
  }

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
