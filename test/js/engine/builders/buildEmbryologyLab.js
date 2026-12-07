import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

export const PREGNANCY_STAGES = [
  {
    id: 0,
    week: 1,
    trimester: 'Trimester 1 · Days 0–9',
    title: 'Week 1 · Fertilization & Implantation (Day 0–9)',
    size: '0.1–0.2 mm (Oocyte → Morula → Blastocyst)',
    summary: 'Ovulation releases the Oocyte from the Ovary → Fertilization in the Fallopian Ampulla (Day 0) → Zygote & Cleavage (Days 1–3) → Compacted Morula (Day 4) → Blastocyst Hatching (Days 5–7) → Endometrial Implantation & β-hCG (Days 8–9)!',
  },
  {
    id: 1,
    week: 8,
    trimester: 'Trimester 1 · Embryogenesis',
    title: 'Weeks 6–8 · Embryo & Heartbeat',
    size: '~1.6 cm (Raspberry size)',
    summary: 'Primitive heart beats (~150 BPM), Neural Tube closes (Folic Acid prevents Spina Bifida!), Yolk Sac nourishes early embryo & limb buds sprout!',
  },
  {
    id: 2,
    week: 12,
    trimester: 'Trimester 1 · End of 1st Tri',
    title: 'Week 12 · Placenta & Umbilical Cord',
    size: '~6 cm (Lime size · NHS Dating Scan)',
    summary: 'Placenta takes over Progesterone production; 3-vessel Umbilical Cord ("AVA": 2 Arteries + 1 Vein) connects fetus to maternal circulation!',
  },
  {
    id: 3,
    week: 20,
    trimester: 'Trimester 2 · Mid-Pregnancy',
    title: 'Week 20 · NHS Anomaly Scan',
    size: '~25 cm (Banana size)',
    summary: 'All major organs visible on 20-week ultrasound; mother feels fetal movements ("quickening"); protective Amniotic Fluid cushions the growing fetus.',
  },
  {
    id: 4,
    week: 30,
    trimester: 'Trimester 3 · Lung Maturation',
    title: 'Week 30 · Brain & Lung Surfactant',
    size: '~40 cm · ~1.4 kg',
    summary: 'Rapid cerebral cortex folding & subcutaneous fat deposition; Type II pneumocytes begin making DPPC Surfactant so alveoli stay open at birth!',
  },
  {
    id: 5,
    week: 40,
    trimester: 'Trimester 3 · Full-Term Birth',
    title: 'Week 40 · Cephalic Engagement & Birth',
    size: '~50 cm · ~3.4 kg (Full Term!)',
    summary: 'Fetus turns head-down (Cephalic Vertex) engaging the Female Bony Pelvis; Oxytocin contractions dilate the Cervix to 10 cm for delivery!',
  },
];

/**
 * Helper: Build a curved open-cutaway half-pipe tube along a 3D CatmullRomCurve3
 * so internal embryonic stages are 100% visible from the anterior cutaway view.
 */
function buildCutawayTubeGeometry(curve, radialRadius, tubularSegments = 72, radialSegments = 18, thetaStart = Math.PI * 0.92, thetaLength = Math.PI * 1.16, radiusFn = null) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    const p = curve.getPointAt(u);
    const r = radiusFn ? radiusFn(u) : radialRadius;
    const tangent = frames.tangents[i];

    // Build a stable anterior-facing frame (+Z always stays open toward the viewer!)
    const forwardZ = new THREE.Vector3(0, 0, 1);
    const side = new THREE.Vector3().crossVectors(tangent, forwardZ).normalize();
    if (side.lengthSq() < 0.001) side.set(1, 0, 0);
    const front = new THREE.Vector3().crossVectors(side, tangent).normalize();
    if (front.z < 0) front.negate();

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const angle = thetaStart + v * thetaLength;
      // angle=0 -> +front (+Z), angle=PI -> -front (-Z back wall), angle=PI/2 & 3PI/2 -> top/bottom walls
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const vx = p.x + r * (front.x * cosA + side.x * sinA);
      const vy = p.y + r * (front.y * cosA + side.y * sinA);
      const vz = p.z + r * (front.z * cosA + side.z * sinA);
      positions.push(vx, vy, vz);
      uvs.push(u, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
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
 * Helper: Build a 100% seamless variable-radius organic lofted 3D skin mesh along a CatmullRomCurve3
 * with closed rounded end-caps (eliminates stacked spheres / seams on fetal torso, arms & legs!).
 */
function buildTaperedLoftGeometry(curve, rxFn, rzFn, tubularSegs = 40, radialSegs = 24) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const indices = [];

  // Sample rings from u=0 -> u=1 with smooth hemispherical taper at the very tips
  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    const p = curve.getPointAt(u);
    const tangent = frames.tangents[i];

    // Build stable Z-aligned lateral axis so torso/limb cross-sections never twist!
    const zAxis = new THREE.Vector3(0, 0, 1);
    const side = new THREE.Vector3().crossVectors(tangent, zAxis);
    if (side.lengthSq() < 0.0005) side.set(1, 0, 0);
    else side.normalize();
    const lat = new THREE.Vector3().crossVectors(side, tangent).normalize();

    // Smooth rounded dome cap taper at u=0 and u=1 (generous 14% dome so ends are organically rounded, never flat!)
    let endCap = 1.0;
    if (u < 0.12) endCap = Math.sin((u / 0.12) * (Math.PI / 2));
    else if (u > 0.84) endCap = Math.sin(((1 - u) / 0.16) * (Math.PI / 2));
    endCap = Math.max(0.002, endCap);

    const rx = rxFn(u) * endCap;
    const rz = rzFn(u) * endCap;

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const vx = p.x + side.x * ca * rx + lat.x * sa * rz;
      const vy = p.y + side.y * ca * rx + lat.y * sa * rz;
      const vz = p.z + side.z * ca * rx + lat.z * sa * rz;
      positions.push(vx, vy, vz);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Sculpt ONE single seamless high-resolution 3D Human Fetal Head (facing -X!)
 * using smooth continuous Gaussian sculpting (forehead, eye orbits, rosy cheeks, button nose, lips & chin)
 * plus smooth vertex-color skin/blush/scalp shading — ZERO stuck-on balls or helmet seams!
 */
function buildSculptedFetalHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.235, 64, 48);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const baseSkin = new THREE.Color(0xf0b89a);
  const blushCol = new THREE.Color(0xe5907c);
  const lipCol = new THREE.Color(0xd9736b);
  const browTint = new THREE.Color(0xd89f83);
  const tmpCol = new THREE.Color();

  const gauss = (dx, dy, dz, sx, sy, sz) => Math.exp(-0.5 * ((dx / sx) ** 2 + (dy / sy) ** 2 + (dz / sz) ** 2));

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // 1. Overall anatomical infant cranium shape: rounded occiput (+X), gentle infant forehead (-X,+Y), tapered jaw/chin (-Y)
    x *= 1.04;
    y *= 1.09;
    z *= 0.94;

    // Gentle cranial occiput fullness in upper back (+X, +Y)
    if (x > 0 && y > -0.05) {
      x += 0.025 * gauss(x - 0.14, y - 0.08, z, 0.16, 0.16, 0.22);
    }

    // Taper lower jaw smoothly toward delicate baby chin (real infant oval, not a round beachball!)
    if (y < -0.02) {
      const jawT = THREE.MathUtils.clamp((-0.02 - y) / 0.24, 0, 1);
      z *= 1.0 - jawT * 0.24;
      if (x > 0) x *= 1.0 - jawT * 0.22; // tuck posterior jaw cleanly into neck
    }

    // 2. Sculpt anterior facial features on the -X face surface!
    if (x < 0.02) {
      // Soft rounded infant forehead projection
      x -= 0.018 * gauss(x + 0.18, y - 0.10, z, 0.14, 0.09, 0.16);

      // Gentle recessed eye sockets (left & right at z = ±0.078, y = 0.012)
      const eyeL = gauss(x + 0.21, y - 0.012, z - 0.078, 0.08, 0.036, 0.045);
      const eyeR = gauss(x + 0.21, y - 0.012, z + 0.078, 0.08, 0.036, 0.045);
      x += 0.022 * (eyeL + eyeR);

      // Soft continuous chubby baby cheeks (blended smoothly right out of the mesh!)
      const chL = gauss(x + 0.18, y + 0.068, z - 0.088, 0.09, 0.058, 0.062);
      const chR = gauss(x + 0.18, y + 0.068, z + 0.088, 0.09, 0.058, 0.062);
      x -= 0.020 * (chL + chR);
      z += 0.018 * (chL - chR);

      // Cute delicate baby button nose rising smoothly out of the center face!
      const noseTip = gauss(x + 0.22, y + 0.046, z, 0.06, 0.026, 0.028);
      const noseBridge = gauss(x + 0.22, y + 0.012, z, 0.06, 0.035, 0.020);
      x -= 0.036 * noseTip + 0.012 * noseBridge;
      y -= 0.006 * noseTip;

      // Delicate upper & lower baby lips
      const lipU = gauss(x + 0.21, y + 0.096, z, 0.06, 0.014, 0.036);
      const lipL = gauss(x + 0.20, y + 0.118, z, 0.06, 0.014, 0.030);
      const mouthCrease = gauss(x + 0.21, y + 0.107, z, 0.05, 0.006, 0.034);
      x -= 0.016 * lipU + 0.014 * lipL - 0.010 * mouthCrease;

      // Soft rounded baby chin
      const chinBump = gauss(x + 0.17, y + 0.165, z, 0.08, 0.042, 0.052);
      x -= 0.016 * chinBump;
      y -= 0.010 * chinBump;
    }

    pos.setXYZ(i, x, y, z);

    // 3. Soft anatomical vertex color blending (warm skin + rosy cheeks + soft lips + subtle eye shadow!)
    tmpCol.copy(baseSkin);
    if (x < 0) {
      const blushAmt = Math.min(0.45, 0.42 * (gauss(x + 0.19, y + 0.068, z - 0.088, 0.09, 0.055, 0.062) + gauss(x + 0.19, y + 0.068, z + 0.088, 0.09, 0.055, 0.062)));
      tmpCol.lerp(blushCol, blushAmt);
      const lipAmt = Math.min(0.55, 0.55 * gauss(x + 0.21, y + 0.105, z, 0.06, 0.022, 0.038));
      tmpCol.lerp(lipCol, lipAmt);
      const orbitShade = Math.min(0.28, 0.26 * (gauss(x + 0.21, y - 0.012, z - 0.078, 0.08, 0.032, 0.044) + gauss(x + 0.21, y - 0.012, z + 0.078, 0.08, 0.032, 0.044)));
      tmpCol.lerp(browTint, orbitShade);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper: Build a detailed anatomical 3D Spermatozoon (Acrosome Cap, Head, Mitochondrial Midpiece, & articulated Flagellum!)
 */
function buildRealisticSperm(scale = 1.0) {
  const g = new THREE.Group();

  const headMat = new THREE.MeshPhysicalMaterial({
    color: 0x6366f1,
    emissive: 0x312e81,
    emissiveIntensity: 0.25,
    roughness: 0.22,
    clearcoat: 0.55,
  });
  const acrosomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde68a,
    emissive: 0xb45309,
    emissiveIntensity: 0.22,
    roughness: 0.2,
    clearcoat: 0.6,
  });
  const midMat = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.22,
    roughness: 0.3,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.18,
    roughness: 0.35,
  });

  // Oval Head (paternal nucleus) pointing along +X
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 10), headMat);
  head.scale.set(1.55, 0.86, 0.65);
  g.add(head);

  // Acrosome Cap covering anterior 2/3 of head
  const acro = new THREE.Mesh(new THREE.SphereGeometry(0.0375, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), acrosomeMat);
  acro.rotation.z = -Math.PI / 2;
  acro.scale.set(0.88, 1.56, 0.67);
  acro.position.x = 0.004;
  g.add(acro);

  // Mitochondrial Midpiece
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.068, 10), midMat);
  mid.rotation.z = Math.PI / 2;
  mid.position.x = -0.072;
  g.add(mid);

  // Articulated 5-segment undulating Flagellum
  const tailSegs = [];
  let prev = g;
  let offsetX = -0.105;
  for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group();
    pivot.position.x = i === 0 ? offsetX : -0.056;
    const rTop = 0.009 * (1 - i * 0.14);
    const rBot = 0.009 * (1 - (i + 1) * 0.14);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.0025, rBot), Math.max(0.003, rTop), 0.06, 7), tailMat);
    seg.rotation.z = Math.PI / 2;
    seg.position.x = -0.028;
    pivot.add(seg);
    prev.add(pivot);
    tailSegs.push(pivot);
    prev = pivot;
  }

  g.scale.setScalar(scale);
  g.userData.anatomyLabel = 'Spermatozoon (Acrosome Cap · 23 Paternal Chromosomes · Mitochondrial Midpiece · Motile Flagellum)';
  return { group: g, tailSegs };
}

/**
 * Clinical 3D Embryology & Fetal Development Simulator (Fertilization Day 0–9 -> Full-Term Birth Week 40!)
 * Combines:
 *  - Stage 1 (Week 1 · Days 0–9): Realistic anatomical 3D cutaway of Ovary (follicles, ovulation, corpus luteum),
 *    Fimbriae, Open-Cutaway Fallopian Tube & Vascular Uterine Endometrium showing every Day 0–9 cellular milestone!
 *  - Stages 2–6 (Weeks 6–40): Translucent expanding Uterus, Amniotic Sac, Placenta, 3-Vessel Umbilical Cord ("AVA"),
 *    animated beating Fetal Heart, smooth gestational growth & head-down Cephalic rotation into the REAL NIH CT Female Pelvis!
 */
export function buildEmbryologyLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'EmbryologyLabRoot';

  const state = {
    week: 1, // 1..40
    playing: true,
    pelvisLoaded: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // VIEW A (WEEK 1 · DAYS 0–9): REALISTIC 3D OVARY, FALLOPIAN TUBE & UTERINE IMPLANTATION CUTAWAY!
  // =========================================================================
  const fertGroup = new THREE.Group();
  fertGroup.position.set(0.04, 0.04, 0);
  root.add(fertGroup);

  // --- Shared Clinical Tissue Materials ---
  const serosaMat = new THREE.MeshPhysicalMaterial({
    color: 0xe98c9e,
    roughness: 0.36,
    clearcoat: 0.22,
    side: THREE.DoubleSide,
  });
  const mucosaMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7b8c4,
    roughness: 0.44,
    clearcoat: 0.14,
    side: THREE.DoubleSide,
  });
  const myometriumMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2b5c0,
    roughness: 0.42,
    clearcoat: 0.12,
  });
  const endometriumMat = new THREE.MeshPhysicalMaterial({
    color: 0xcf4f6d,
    emissive: 0x4c0519,
    emissiveIntensity: 0.12,
    roughness: 0.46,
    clearcoat: 0.18,
  });
  const ovaryOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0a6b7,
    roughness: 0.38,
    clearcoat: 0.2,
    side: THREE.DoubleSide,
  });
  const ovaryStromaMat = new THREE.MeshPhysicalMaterial({
    color: 0xfde8ef,
    roughness: 0.48,
    clearcoat: 0.08,
  });
  const zonaGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe9d5ff,
    roughness: 0.14,
    clearcoat: 0.7,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const blastomereMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9689a,
    emissive: 0x500724,
    emissiveIntensity: 0.12,
    roughness: 0.28,
    clearcoat: 0.35,
  });
  const nucleusMat = new THREE.MeshStandardMaterial({
    color: 0x6b21a8,
    roughness: 0.32,
    transparent: true,
    opacity: 0.85,
  });
  const coronaCellMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5d0fe,
    roughness: 0.4,
    transparent: true,
    opacity: 0.72,
  });

  // -------------------------------------------------------------------------
  // 1. CUTAWAY OVARY (Lower-Left) — Primordial/Growing Follicles, Ovulation & Corpus Luteum!
  // -------------------------------------------------------------------------
  const ovaryGroup = new THREE.Group();
  ovaryGroup.position.set(-0.62, -0.34, -0.02);
  ovaryGroup.rotation.z = 0.22;
  fertGroup.add(ovaryGroup);

  // Back hemisphere of almond-shaped Ovary (cutaway open toward +Z!)
  const ovaryBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 32, 22, Math.PI, Math.PI, 0, Math.PI),
    ovaryOuterMat
  );
  ovaryBack.scale.set(1.25, 0.72, 0.62);
  ovaryBack.userData.anatomyLabel = 'Ovary (Cutaway Showing Folliculogenesis, Ovulation & Corpus Luteum)';
  ovaryGroup.add(ovaryBack);

  // Cutaway inner ovarian stroma disc
  const ovaryFace = new THREE.Mesh(new THREE.CircleGeometry(0.545, 36), ovaryStromaMat);
  ovaryFace.scale.set(1.23, 0.70, 1);
  ovaryFace.position.z = 0.01;
  ovaryFace.userData.anatomyLabel = 'Ovarian Cortex & Stroma (Houses Developing Follicles)';
  ovaryGroup.add(ovaryFace);

  // Thick pink cutaway capsule rim around the ovary face
  const ovaryRim = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.048, 12, 40), ovaryOuterMat);
  ovaryRim.scale.set(1.23, 0.70, 0.75);
  ovaryRim.position.z = 0.01;
  ovaryGroup.add(ovaryRim);

  // Primordial & Growing Secondary Follicles embedded across the ovarian stroma
  const follicleData = [
    [0.24, 0.14, 0.055, 0xfbcfe8],
    [0.06, 0.20, 0.078, 0xf9a8d4],
    [-0.18, 0.16, 0.105, 0xf472b6],
    [-0.42, 0.04, 0.125, 0xec4899], // Mature Antral (Graafian) follicle nearing ovulation!
  ];
  follicleData.forEach(([fx, fy, fr, col]) => {
    const fWall = new THREE.Mesh(
      new THREE.CircleGeometry(fr, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, transparent: true, opacity: 0.55 })
    );
    fWall.position.set(fx, fy, 0.025);
    const fOocyte = new THREE.Mesh(
      new THREE.SphereGeometry(fr * 0.38, 14, 12),
      new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, roughness: 0.3 })
    );
    fOocyte.position.set(fx + fr * 0.12, fy, 0.032);
    fWall.userData.anatomyLabel = 'Developing Ovarian Follicle (FSH-Stimulated Folliculogenesis)';
    ovaryGroup.add(fWall, fOocyte);
  });

  // Ruptured Graafian Follicle Crater (Ovulation site on far-left pole releasing Oocyte!)
  const ruptureCup = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.038, 10, 22, Math.PI * 1.45),
    new THREE.MeshPhysicalMaterial({ color: 0xbe123c, roughness: 0.35 })
  );
  ruptureCup.position.set(-0.56, -0.14, 0.045);
  ruptureCup.rotation.z = -0.55;
  ruptureCup.userData.anatomyLabel = 'Ruptured Graafian Follicle (LH Surge Triggers Ovulation!)';
  ovaryGroup.add(ruptureCup);

  // Scalloped Golden Corpus Luteum (secretes Progesterone to maintain Endometrium!)
  const luteumGroup = new THREE.Group();
  luteumGroup.position.set(-0.04, -0.14, 0.035);
  const lutMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.15, roughness: 0.42 });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), lutMat);
    lobe.position.set(Math.cos(ang) * 0.082, Math.sin(ang) * 0.068, 0.01);
    lobe.scale.set(1.1, 0.9, 0.55);
    lobe.userData.anatomyLabel = 'Corpus Luteum (Secretes Progesterone; Maintained by β-hCG in Pregnancy!)';
    luteumGroup.add(lobe);
  }
  const lutCore = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }));
  lutCore.scale.set(1, 0.85, 0.4);
  luteumGroup.add(lutCore);
  ovaryGroup.add(luteumGroup);

  // Ovarian Ligament connecting right pole of Ovary to lateral Uterine wall
  const ligCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, -0.18, -0.02),
    new THREE.Vector3(0.45, 0.06, -0.04),
    new THREE.Vector3(0.95, 0.24, -0.05),
  ]);
  const ovarianLig = new THREE.Mesh(new THREE.TubeGeometry(ligCurve, 20, 0.048, 10, false), serosaMat);
  ovarianLig.userData.anatomyLabel = 'Ovarian Ligament (Anchors Ovary to Lateral Uterus)';
  fertGroup.add(ovarianLig);

  // -------------------------------------------------------------------------
  // 2. OPEN-CUTAWAY FALLOPIAN TUBE (Infundibulum + Fimbriae -> Ampulla -> Isthmus!)
  // -------------------------------------------------------------------------
  const tubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.42, -0.74, 0.0),  // Infundibulum / Ovulation entry
    new THREE.Vector3(-1.88, -0.34, 0.0),  // Lower Ampulla (Day 0 Fertilization)
    new THREE.Vector3(-1.98, 0.22, 0.0),   // Upper Ampulla (Day 1 Zygote)
    new THREE.Vector3(-1.62, 0.72, 0.0),   // First Cleavage bend
    new THREE.Vector3(-1.02, 0.90, 0.0),   // Day 2 (2-Cell)
    new THREE.Vector3(-0.38, 0.79, 0.0),   // Day 3 (4-Cell)
    new THREE.Vector3(0.28, 0.66, 0.0),    // Day 3–4 (8-Cell Uncompacted Morula)
    new THREE.Vector3(0.88, 0.49, 0.0),    // Day 4 (Compacted Morula entering Uterine Horn)
    new THREE.Vector3(1.22, 0.28, 0.0),    // Uterotubal Junction opening into Uterine Cavity
  ]);

  // Anatomical flaring radius: wide at Infundibulum/Ampulla, gently narrower at Isthmus!
  const tubeRadiusFn = (u) => {
    if (u < 0.12) return 0.29 - u * 0.45; // flared infundibulum
    if (u < 0.45) return 0.245;            // wide ampulla
    return 0.245 - (u - 0.45) * 0.085;     // gently tapering isthmus
  };

  // Outer muscular Serosa half-pipe shell
  const outerTubeGeo = buildCutawayTubeGeometry(tubeCurve, 0.26, 76, 18, Math.PI * 0.56, Math.PI * 0.88, (u) => tubeRadiusFn(u) + 0.055);
  const outerTubeMesh = new THREE.Mesh(outerTubeGeo, serosaMat);
  outerTubeMesh.userData.anatomyLabel = 'Fallopian Tube / Uterine Tube (Ampulla is the Usual Site of Fertilization!)';
  fertGroup.add(outerTubeMesh);

  // Inner pleated ciliated Mucosa half-pipe lining (slightly recessed for crisp anatomical wall thickness!)
  const innerTubeGeo = buildCutawayTubeGeometry(tubeCurve, 0.22, 76, 16, Math.PI * 0.54, Math.PI * 0.92, (u) => tubeRadiusFn(u));
  const innerTubeMesh = new THREE.Mesh(innerTubeGeo, mucosaMat);
  innerTubeMesh.position.z = 0.015;
  innerTubeMesh.userData.anatomyLabel = 'Ciliated Fallopian Mucosa (Sweeps Zygote & Morula Toward Uterus Over 4 Days!)';
  fertGroup.add(innerTubeMesh);

  // Subtle top and bottom cutaway edge lips along the Fallopian tube for realistic 3D wall cross-section
  [0.55 * Math.PI, 1.45 * Math.PI].forEach((edgeAngle) => {
    const lipPts = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const p = tubeCurve.getPointAt(u);
      const tan = tubeCurve.getTangentAt(u);
      const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 0, 1)).normalize();
      const r = tubeRadiusFn(u) + 0.028;
      lipPts.push(new THREE.Vector3(p.x + side.x * Math.sin(edgeAngle) * r, p.y + side.y * Math.sin(edgeAngle) * r, 0.01));
    }
    const lipMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lipPts), 48, 0.032, 8, false), serosaMat);
    fertGroup.add(lipMesh);
  });

  // Sweeping Feathered Fimbriae framing the Infundibulum & cradling the Ovulating Ovary!
  const fimbriaSpecs = [
    [[-1.44, -0.58, 0.04], [-1.36, -0.32, 0.06], [-1.18, -0.10, 0.05]],
    [[-1.48, -0.64, 0.05], [-1.32, -0.44, 0.08], [-1.14, -0.26, 0.06]],
    [[-1.46, -0.72, 0.04], [-1.26, -0.58, 0.07], [-1.12, -0.44, 0.06]],
    [[-1.40, -0.78, 0.03], [-1.22, -0.74, 0.06], [-1.06, -0.66, 0.05]],
    [[-1.36, -0.84, 0.02], [-1.18, -0.92, 0.05], [-1.04, -0.96, 0.04]],
    [[-1.46, -0.82, 0.03], [-1.30, -1.00, 0.04], [-1.18, -1.08, 0.03]],
    [[-1.56, -0.76, 0.02], [-1.46, -0.98, 0.03], [-1.36, -1.10, 0.02]],
  ];
  fimbriaSpecs.forEach((pts) => {
    const fc = new THREE.CatmullRomCurve3(pts.map((a) => new THREE.Vector3(...a)));
    const fm = new THREE.Mesh(new THREE.TubeGeometry(fc, 14, 0.036, 8, false), serosaMat);
    fm.userData.anatomyLabel = 'Fimbriae of Infundibulum (Sweep Released Oocyte Into Fallopian Tube!)';
    fertGroup.add(fm);
  });

  // -------------------------------------------------------------------------
  // 3. CUTAWAY UTERUS & THICK VASCULAR ENDOMETRIUM WALL (Right Side!)
  // -------------------------------------------------------------------------
  const uterusWallGroup = new THREE.Group();
  fertGroup.add(uterusWallGroup);

  // Outer Muscular Myometrium Cutaway Wall (Fundus arching across top-right & thick body descending right!)
  const myoShape = new THREE.Shape();
  myoShape.moveTo(0.45, 0.72);
  myoShape.quadraticCurveTo(1.22, 1.20, 2.24, 1.18);
  myoShape.lineTo(2.26, -1.16);
  myoShape.lineTo(0.84, -1.16);
  myoShape.quadraticCurveTo(0.76, -0.45, 0.56, 0.14);
  myoShape.quadraticCurveTo(0.42, 0.44, 0.45, 0.72);

  // Cut out the Uterine Cavity along the right-center so the Blastocyst visibly floats down & implants!
  const myoGeo = new THREE.ExtrudeGeometry(myoShape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 });
  myoGeo.translate(0, 0, -0.28);
  const myoMesh = new THREE.Mesh(myoGeo, myometriumMat);
  myoMesh.userData.anatomyLabel = 'Uterus — Myometrium (Smooth Muscle Wall Surrounding Uterine Cavity)';
  uterusWallGroup.add(myoMesh);

  // Cutaway Uterine Cavity dark-rose concave interior niche on the right side
  const cavShape = new THREE.Shape();
  cavShape.moveTo(1.06, 0.42);
  cavShape.quadraticCurveTo(1.56, 0.34, 1.66, -0.05);
  cavShape.quadraticCurveTo(1.74, -0.58, 1.72, -1.14);
  cavShape.lineTo(1.06, -1.14);
  cavShape.quadraticCurveTo(1.04, -0.46, 0.96, 0.06);
  cavShape.quadraticCurveTo(0.92, 0.32, 1.06, 0.42);
  const cavMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(cavShape, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xfad4dc, roughness: 0.5, side: THREE.DoubleSide })
  );
  cavMesh.position.z = -0.015;
  cavMesh.userData.anatomyLabel = 'Uterine Cavity (Where Blastocyst Hatches on Day 6–7 Before Implantation!)';
  uterusWallGroup.add(cavMesh);

  // Rich Crimson Vascular Endometrium Wall lining the right implantation border!
  const endoCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.16, 0.44, 0.02),
    new THREE.Vector3(1.56, 0.26, 0.03),
    new THREE.Vector3(1.66, -0.22, 0.03),
    new THREE.Vector3(1.72, -0.78, 0.03),
    new THREE.Vector3(1.76, -1.14, 0.02),
  ]);
  const endoTube = new THREE.Mesh(new THREE.TubeGeometry(endoCurve, 36, 0.145, 14, false), endometriumMat);
  endoTube.scale.set(1.0, 1.0, 0.65);
  endoTube.userData.anatomyLabel = 'Vascular Endometrium (Progesterone-Primed Secretory Lining for Implantation!)';
  uterusWallGroup.add(endoTube);

  // Left endometrial border of cavity for symmetric cutaway depth
  const endoLeftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.92, 0.20, 0.01),
    new THREE.Vector3(1.02, -0.35, 0.02),
    new THREE.Vector3(1.08, -1.12, 0.02),
  ]);
  const endoLeft = new THREE.Mesh(new THREE.TubeGeometry(endoLeftCurve, 24, 0.085, 10, false), endometriumMat);
  endoLeft.scale.set(1.0, 1.0, 0.65);
  uterusWallGroup.add(endoLeft);

  // -------------------------------------------------------------------------
  // 4. ALL DAY 0 -> DAY 9 REALISTIC 3D CELLULAR STAGES ALONG THE PATH!
  // -------------------------------------------------------------------------
  const stagesMeshes = [];

  const addCoronaRing = (parent, radius = 0.17, count = 16) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), coronaCellMat);
      c.position.set(Math.cos(a) * radius, Math.sin(a) * radius, (i % 2 ? 0.02 : -0.02));
      parent.add(c);
    }
  };

  // Helper to register each chronological embryo stage
  const makeStageNode = (pos, label) => {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.userData.anatomyLabel = label;
    fertGroup.add(g);
    stagesMeshes.push(g);
    return g;
  };

  // --- STAGE 0: OVULATION (Oocyte emerging from ruptured follicle into Fimbriae!) ---
  const stOvulation = makeStageNode([-1.34, -0.66, 0.09], 'Ovulation: Mature Oocyte Released From Ruptured Graafian Follicle');
  stOvulation.add(new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), zonaGlassMat));
  stOvulation.add(new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), blastomereMat));
  addCoronaRing(stOvulation, 0.165, 16);

  // --- STAGE 1: DAY 0 · FERTILIZATION IN AMPULLA (Oocyte + Acrosome Reaction!) ---
  const stFert = makeStageNode([-1.84, -0.34, 0.09], 'Day 0 · Fertilization in Ampulla (Sperm Acrosome Penetrates Zona Pellucida!)');
  stFert.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 16), zonaGlassMat));
  stFert.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 22, 16), blastomereMat));
  const oNuc = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), nucleusMat);
  oNuc.position.set(0.02, 0.01, 0.06);
  stFert.add(oNuc);
  addCoronaRing(stFert, 0.172, 16);

  // --- STAGE 2: DAY 1 · FERTILIZED EGG / ZYGOTE (2 Fusing Pronuclei!) ---
  const stZygote = makeStageNode([-1.96, 0.22, 0.09], 'Day 1 · Fertilized Egg (Zygote — 23 Maternal + 23 Paternal Pronuclei Fusing to 46!)');
  stZygote.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 16), zonaGlassMat));
  stZygote.add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 16), blastomereMat));
  const matPronuc = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.25 }));
  matPronuc.position.set(-0.035, 0.01, 0.075);
  const patPronuc = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 }));
  patPronuc.position.set(0.035, -0.01, 0.075);
  stZygote.add(matPronuc, patPronuc);
  addCoronaRing(stZygote, 0.168, 12);

  // --- STAGE 3: DAY 1.5 · FIRST CLEAVAGE ---
  const stCleav = makeStageNode([-1.60, 0.72, 0.09], 'Day 1.5 · First Mitotic Cleavage (Zygote Begins Dividing Inside Zona Pellucida)');
  stCleav.add(new THREE.Mesh(new THREE.SphereGeometry(0.148, 20, 16), zonaGlassMat));
  [-0.044, 0.044].forEach((dx) => {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 14), blastomereMat);
    c.scale.set(0.86, 1.15, 0.92);
    c.position.x = dx;
    stCleav.add(c);
  });

  // --- STAGE 4: DAY 2 · 2-CELL STAGE ---
  const st2Cell = makeStageNode([-1.02, 0.89, 0.09], 'Day 2 · 2-Cell Stage (2 Equal Blastomeres — No Net Growth Inside Zona Pellucida)');
  st2Cell.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), zonaGlassMat));
  [-0.052, 0.052].forEach((dx) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), blastomereMat);
    b.scale.set(0.84, 1.18, 0.92);
    b.position.x = dx;
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), nucleusMat);
    n.position.set(dx, 0, 0.052);
    st2Cell.add(b, n);
  });

  // --- STAGE 5: DAY 3 · 4-CELL STAGE ---
  const st4Cell = makeStageNode([-0.38, 0.78, 0.09], 'Day 3 · 4-Cell Stage (4 Dividing Blastomeres Traveling Down Fallopian Tube)');
  st4Cell.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), zonaGlassMat));
  [
    [-0.048, 0.045, 0.015],
    [0.048, 0.045, -0.015],
    [-0.045, -0.045, -0.015],
    [0.045, -0.045, 0.02],
  ].forEach(([bx, by, bz]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), blastomereMat);
    b.position.set(bx, by, bz);
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), nucleusMat);
    n.position.set(bx, by, bz + 0.045);
    st4Cell.add(b, n);
  });

  // --- STAGE 6: DAY 3–4 · 8-CELL UNCOMPACTED MORULA ---
  const st8Cell = makeStageNode([0.26, 0.65, 0.09], 'Day 3–4 · 8-Cell Uncompacted Morula');
  st8Cell.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), zonaGlassMat));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.068 : 0.042;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), blastomereMat);
    b.position.set(Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 0.032 : -0.018));
    st8Cell.add(b);
  }

  // --- STAGE 7: DAY 4 · 16-CELL COMPACTED MORULA (Mulberry Cluster Entering Uterus!) ---
  const stMorula = makeStageNode([0.86, 0.48, 0.09], 'Day 4 · 16-Cell Compacted Morula (Tight Mulberry Cluster Entering Uterine Cavity!)');
  stMorula.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), zonaGlassMat));
  for (let i = 0; i < 16; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 16);
    const th = Math.PI * (1 + Math.sqrt(5)) * i;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), blastomereMat);
    b.position.set(Math.sin(phi) * Math.cos(th) * 0.075, Math.cos(phi) * 0.075, Math.sin(phi) * Math.sin(th) * 0.075);
    stMorula.add(b);
  }

  // --- STAGE 8: DAY 5 · EARLY BLASTOCYST (Cutaway Showing Trophectoderm + Blastocoel + Inner Cell Mass!) ---
  const stBlasto = makeStageNode([1.28, 0.14, 0.09], 'Day 5 · Early Blastocyst (Outer Trophectoderm Ring + Hollow Blastocoel + Inner Cell Mass!)');
  stBlasto.add(new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 16), zonaGlassMat));
  // Hollow fluid Blastocoel cavity backdrop
  const blastoCavity = new THREE.Mesh(
    new THREE.CircleGeometry(0.125, 22),
    new THREE.MeshPhysicalMaterial({ color: 0xf5d0fe, roughness: 0.3, transparent: true, opacity: 0.55 })
  );
  blastoCavity.position.z = -0.01;
  stBlasto.add(blastoCavity);
  // Outer ring of Trophectoderm cells (will form Placenta!)
  const trophMat = new THREE.MeshPhysicalMaterial({ color: 0xc026d3, roughness: 0.32, clearcoat: 0.3 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tc = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), trophMat);
    tc.position.set(Math.cos(a) * 0.122, Math.sin(a) * 0.122, 0.015);
    stBlasto.add(tc);
  }
  // Polar Inner Cell Mass / Embryoblast (will form the Baby!)
  const icmMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.25, roughness: 0.28 });
  [
    [-0.045, 0.055, 0.025],
    [-0.01, 0.072, 0.03],
    [-0.072, 0.025, 0.022],
    [-0.03, 0.025, 0.032],
    [0.015, 0.042, 0.025],
  ].forEach(([ix, iy, iz]) => {
    const ic = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), icmMat);
    ic.position.set(ix, iy, iz);
    stBlasto.add(ic);
  });

  // --- STAGE 9: DAY 6–7 · LATE-STAGE BLASTOCYST (HATCHING OUT OF ZONA PELLUCIDA!) ---
  const stHatch = makeStageNode([1.36, -0.34, 0.09], 'Day 6–7 · Late-Stage Blastocyst Hatching Out of Zona Pellucida Inside Uterus!');
  // Split Zona Pellucida shell left behind on upper-left side
  const emptyShell = new THREE.Mesh(
    new THREE.TorusGeometry(0.135, 0.018, 8, 24, Math.PI * 1.35),
    new THREE.MeshPhysicalMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.7, roughness: 0.2 })
  );
  emptyShell.position.set(-0.06, 0.05, 0.02);
  emptyShell.rotation.z = 0.65;
  stHatch.add(emptyShell);
  // Hatched Blastocyst squeezing out toward Endometrial wall!
  const hatchCav = new THREE.Mesh(new THREE.CircleGeometry(0.128, 22), new THREE.MeshPhysicalMaterial({ color: 0xfce7f3, roughness: 0.3 }));
  hatchCav.position.set(0.05, -0.03, -0.005);
  stHatch.add(hatchCav);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tc = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), trophMat);
    tc.position.set(0.05 + Math.cos(a) * 0.125, -0.03 + Math.sin(a) * 0.125, 0.02);
    stHatch.add(tc);
  }
  [
    [0.08, 0.02, 0.03],
    [0.105, -0.015, 0.03],
    [0.065, -0.01, 0.035],
    [0.095, -0.05, 0.028],
  ].forEach(([ix, iy, iz]) => {
    const ic = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), icmMat);
    ic.position.set(ix, iy, iz);
    stHatch.add(ic);
  });

  // --- STAGE 10: DAY 8–9 · IMPLANTATION OF BLASTOCYST INTO VASCULAR ENDOMETRIUM (EPIBLAST + HYPOBLAST + β-hCG!) ---
  const stImplant = makeStageNode([1.58, -0.82, 0.10], 'Day 8–9 · Implantation in Endometrium (Bilaminar Disc: Epiblast + Hypoblast; Secretes β-hCG!)');
  // Blastocyst cavity burrowing into crimson endometrium
  const impCav = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xf5d0fe, transparent: true, opacity: 0.68, roughness: 0.3 }));
  impCav.scale.set(1.0, 1.0, 0.55);
  stImplant.add(impCav);
  // Invasive Syncytiotrophoblast rootlets burrowing rightward into maternal endometrium!
  const syncMat = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, emissive: 0x581c87, emissiveIntensity: 0.25, roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const ang = -0.7 + (i / 5) * 1.4;
    const rootlet = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 8), syncMat);
    rootlet.position.set(0.14 + Math.cos(ang) * 0.04, Math.sin(ang) * 0.11, 0.02);
    rootlet.rotation.z = -Math.PI / 2 + ang * 0.7;
    stImplant.add(rootlet);
  }
  // Bilaminar Embryonic Disc: Blue EPIBLAST layer + Golden HYPOBLAST layer!
  const epiblastMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.28, roughness: 0.25 });
  const hypoblastMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25, roughness: 0.25 });
  for (let i = 0; i < 4; i++) {
    const dy = -0.048 + i * 0.032;
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), epiblastMat);
    ep.position.set(0.055, dy, 0.065);
    const hy = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), hypoblastMat);
    hy.position.set(0.018, dy, 0.065);
    stImplant.add(ep, hy);
  }

  // Animated β-hCG hormone gold sparkles radiating from implantation site into Endometrium!
  const hcgDots = [];
  const hcgMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), hcgMat);
    stImplant.add(d);
    hcgDots.push({ mesh: d, angle: -0.9 + (i / 7) * 1.8, phase: i / 8 });
  }

  // --- ANIMATED REALISTIC SPERMATOZOA: ENTERING UP FROM CERVIX/UTERUS -> FERTILIZING AT DAY 0 AMPULLA ONLY! ---
  // Note: Ovary ONLY releases the Egg (Oocyte)! Sperm ALWAYS travel UP from the Cervix (bottom of Uterus) -> Ampulla!
  const spermSwimmers = [];

  // 1) 4 spermatozoa visibly rising UP from the lower Uterine Cavity (Cervix -> Uterus -> Uterotubal Junction!)
  const cervixUpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.22, -1.14, 0.08),
    new THREE.Vector3(1.18, -0.64, 0.09),
    new THREE.Vector3(1.14, -0.18, 0.09),
    new THREE.Vector3(1.06, 0.24, 0.09),
  ]);
  for (let i = 0; i < 4; i++) {
    const sp = buildRealisticSperm(0.92);
    fertGroup.add(sp.group);
    spermSwimmers.push({
      ...sp,
      mode: 'cervix_up',
      u: i / 4,
      lateralOffset: (i % 2 === 0 ? 1 : -1) * 0.045,
      phaseOffset: i * 1.5,
    });
  }

  // 2) 3 spermatozoa arriving INSIDE the upper Ampulla lumen to fertilize ONLY the Day 0 Oocyte (100% inside tube wall!)
  [
    [-1.94, -0.14, 0.13, -1.18], // upper-left lumen -> pointing down-right into Day 0 Oocyte
    [-1.80, -0.12, 0.13, -1.65], // upper-center lumen -> pointing down into Day 0 Oocyte
    [-1.70, -0.16, 0.13, -2.18], // upper-right lumen -> pointing down-left into Day 0 Oocyte
  ].forEach(([sx, sy, sz, rotZ], idx) => {
    const sp = buildRealisticSperm(0.84);
    sp.group.position.set(sx, sy, sz);
    sp.group.rotation.z = rotZ;
    fertGroup.add(sp.group);
    spermSwimmers.push({
      ...sp,
      mode: 'dock',
      basePos: new THREE.Vector3(sx, sy, sz),
      rotZ,
      phaseOffset: idx * 1.9,
    });
  });

  // Subtle directional chevrons along Fallopian back wall showing Egg -> Embryo flow (Ovary -> Rightward -> Uterus!)
  const flowArrowMat = new THREE.MeshBasicMaterial({ color: 0xbe185d, transparent: true, opacity: 0.45 });
  [0.28, 0.44, 0.60, 0.76].forEach((u) => {
    const pt = tubeCurve.getPointAt(u);
    const tan = tubeCurve.getTangentAt(u);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 6), flowArrowMat);
    cone.position.set(pt.x, pt.y, 0.03);
    cone.rotation.z = Math.atan2(tan.y, tan.x) - Math.PI / 2;
    fertGroup.add(cone);
  });

  // Animated Golden Progress Ring smoothly stepping/pulsing along the Day 0 -> Day 9 journey!
  const activeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.195, 0.014, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85 })
  );
  activeRing.position.copy(stFert.position);
  activeRing.position.z += 0.05;
  fertGroup.add(activeRing);

  // Clean, well-spaced clickable 3D clinical pins matching Image 1!
  addPin(fertGroup, 'Ovary (Releases Egg ONLY · Ovulation & Corpus Luteum)', [-0.62, -0.96, 0.14], '#db2777', 'The Ovary ONLY produces Eggs (Oocytes) — never sperm! LH surge ruptures the Graafian Follicle releasing the Egg into the Fimbriae; the empty follicle becomes the yellow Corpus Luteum (Progesterone)!');
  addPin(fertGroup, 'Day 0–1 · Fertilization & Zygote (Ampulla)', [-2.12, 0.56, 0.16], '#0284c7', 'Sperm enter from the Cervix (bottom of Uterus), swim UP to meet the newly ovulated Egg here in the Ampulla! First sperm triggers the Cortical Reaction (blocks polyspermy) → 46-chromosome Zygote!');
  addPin(fertGroup, 'Day 2–4 · Embryo Travels Right → Uterus (2→4→8→Morula)', [-0.36, 1.24, 0.16], '#9333ea', 'After fertilization, NO more sperm enter: cilia sweep the dividing Embryo (2-cell → 4-cell → 8-cell → 16-cell Compacted Morula) RIGHTWARD toward the Uterus over 4 days!');
  addPin(fertGroup, 'Day 5–7 · Blastocyst & Zona Hatching', [1.82, 0.42, 0.16], '#c026d3', 'Inside the Uterine Cavity, the Blastocyst forms an outer Trophectoderm (future Placenta), hollow Blastocoel & cyan Inner Cell Mass (future Baby), then hatches out of its Zona Pellucida!');
  addPin(fertGroup, 'Sperm Enter UP From Cervix ↑ · Day 8–9 Implantation (β-hCG)', [1.46, -1.08, 0.16], '#e11d48', 'Blue sperm swim UP from the Cervix into the Uterus to reach the Fallopian Ampulla. Later on Day 8–9, the hatched Blastocyst burrows into the vascular Endometrium (Epiblast + Hypoblast) & secretes β-hCG!');

  // =========================================================================
  // VIEW B (WEEKS 4–40): OPEN-CUTAWAY WOMB & SCULPTED ANATOMICAL 3D EMBRYO -> FULL-TERM FETUS!
  // =========================================================================
  const gestationGroup = new THREE.Group();
  gestationGroup.visible = false;
  root.add(gestationGroup);

  // Translucent REAL NIH CT Female Bony Pelvis framing the lower uterine segment & birth canal!
  const pelvisHolder = new THREE.Group();
  pelvisHolder.position.set(0, -1.16, -0.10);
  gestationGroup.add(pelvisHolder);

  let pelvisStarted = false;
  const ensurePelvisLoaded = () => {
    if (pelvisStarted) return;
    pelvisStarted = true;
    loadNihAlignedOrgan({
      url: NIH_ORGANS.pelvis.urlFemale,
      tr: null,
      dim: NIH_ORGANS.pelvis.dimFemale,
      name: 'Female Bony Pelvis — Gynecoid Birth Canal (NIH CT)',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe7dec8,
          roughness: 0.5,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        }),
    })
      .then((model) => {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        const sc = 2.05 / Math.max(sz.x, 0.001);
        model.scale.multiplyScalar(sc);
        model.updateMatrixWorld(true);
        const pb = new THREE.Box3().setFromObject(model);
        const pc = new THREE.Vector3();
        pb.getCenter(pc);
        model.position.sub(pc);
        pelvisHolder.add(model);
        state.pelvisLoaded = true;
      })
      .catch(() => {});
  };

  // --- OPEN-CUTAWAY GRAVID WOMB (Rich Crimson-Rose Interior Cavity + Thick Muscular Rim — Zero Milky Glare!) ---
  const wombOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2596b,
    roughness: 0.44,
    clearcoat: 0.14,
    side: THREE.FrontSide,
  });
  const wombInnerMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c2238,
    emissive: 0x2d0712,
    emissiveIntensity: 0.25,
    roughness: 0.52,
    side: THREE.BackSide,
  });
  const wombRimMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97383,
    roughness: 0.4,
    clearcoat: 0.18,
  });
  const placentaBaseMat = new THREE.MeshPhysicalMaterial({
    color: 0x9f1239,
    emissive: 0x3b0714,
    emissiveIntensity: 0.22,
    roughness: 0.5,
    clearcoat: 0.16,
  });
  const placentaLobeMat = new THREE.MeshPhysicalMaterial({
    color: 0xbe123c,
    roughness: 0.48,
    clearcoat: 0.18,
  });

  // Warm velvety lifelike organic fetal skin (MATTE subsurface sheen — ZERO shiny plastic glare!)
  const fetusSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xeeb79b,
    emissive: 0x5c2314,
    emissiveIntensity: 0.07,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.0,
    sheen: 0.38,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffdcc9),
  });
  const fetusBlushMat = new THREE.MeshPhysicalMaterial({
    color: 0xe29882,
    roughness: 0.80,
    clearcoat: 0.0,
  });
  const fetusLidMat = new THREE.MeshStandardMaterial({
    color: 0xa66b56,
    roughness: 0.78,
  });

  const wombGroup = new THREE.Group();
  wombGroup.position.set(0, 0.10, 0);
  gestationGroup.add(wombGroup);

  // Back hemisphere outer myometrium + rich crimson concave amniotic cavity interior
  const uterusOuter = new THREE.Mesh(new THREE.SphereGeometry(0.98, 36, 26, Math.PI, Math.PI, 0, Math.PI), wombOuterMat);
  uterusOuter.scale.set(0.88, 1.14, 0.82);
  uterusOuter.userData.anatomyLabel = 'Gravid Uterus — Muscular Myometrium (Expands ~500× During Pregnancy!)';

  const uterusCavity = new THREE.Mesh(new THREE.SphereGeometry(0.91, 36, 26, Math.PI, Math.PI, 0, Math.PI), wombInnerMat);
  uterusCavity.scale.set(0.86, 1.12, 0.78);
  uterusCavity.userData.anatomyLabel = 'Amniotic Sac & Cavity (Sterile Fluid Cushions Baby & Aids Lung Growth!)';

  // Thick smooth anatomical cutaway wall rim framing the open womb
  const uterusRim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.062, 16, 48), wombRimMat);
  uterusRim.scale.set(0.87, 1.13, 0.65);
  uterusRim.userData.anatomyLabel = 'Uterine Wall Cutaway Rim (Myometrium + Decidua)';

  // Cervical Canal Ring at inferior pole (Visibly dilates 0 -> 10 cm at Week 40!)
  const cervixRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.052, 12, 26),
    new THREE.MeshPhysicalMaterial({ color: 0xd97380, roughness: 0.4, clearcoat: 0.12 })
  );
  cervixRing.rotation.x = Math.PI / 2;
  cervixRing.position.set(0, -1.10, -0.06);
  cervixRing.userData.anatomyLabel = 'Cervix (Dilates 0 → 10 cm During Labor via Oxytocin!)';

  // Embedded Lobulated Vascular Placenta nestled flush inside the upper-left uterine wall!
  const placentaGroup = new THREE.Group();
  placentaGroup.position.set(-0.56, 0.36, -0.14);
  placentaGroup.rotation.set(0.12, 0.42, -0.35);
  const placBase = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 16), placentaBaseMat);
  placBase.scale.set(0.42, 1.15, 0.92);
  placBase.userData.anatomyLabel = 'Placenta (Maternal-Fetal O₂, Nutrient & IgG Antibody Exchange — Zero Blood Mixing!)';
  placentaGroup.add(placBase);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), placentaLobeMat);
    lobe.position.set(0.05, Math.sin(a) * 0.21, Math.cos(a) * 0.16);
    lobe.scale.set(0.65, 1.0, 0.9);
    lobe.userData.anatomyLabel = 'Placental Cotyledons (Chorionic Villi Bathing in Maternal Intervillous Blood)';
    placentaGroup.add(lobe);
  }
  const placentaAnchor = new THREE.Vector3(-0.46, 0.32, -0.06);

  // Early Embryonic Yolk Sac (Visible Weeks 4–11 with slender vitelline stalk, regresses at Week 12!)
  const yolkSac = new THREE.Group();
  const yolkOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 18, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.15, roughness: 0.36, clearcoat: 0.2 })
  );
  yolkOrb.userData.anatomyLabel = 'Yolk Sac (First Site of Embryonic Blood Cell Production Before Liver & Marrow!)';
  yolkSac.add(yolkOrb);
  yolkSac.position.set(-0.28, -0.26, 0.06);

  wombGroup.add(uterusOuter, uterusCavity, uterusRim, cervixRing, placentaGroup, yolkSac);

  // --- SCULPTED, LIFELIKE SEAMLESS 3D HUMAN FETUS (Zero Caterpillar Rolls — Continuous Sculpted Skin!) ---
  const fetusPivot = new THREE.Group();
  fetusPivot.position.set(0.10, -0.02, -0.04);
  fetusPivot.rotation.y = 0.24; // Gentle 3/4 view showing sweet sleeping face, curled hands & limbs!
  wombGroup.add(fetusPivot);

  // 1. ONE SINGLE SEAMLESS VARIABLE-RADIUS TORSO (Neck -> Rounded Shoulders -> Ribcage -> Soft Baby Belly -> Rounded Buttocks!)
  const torsoSpline = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.38, 0.0),   // Upper neck joining head cleanly
    new THREE.Vector3(0.10, 0.21, 0.0),   // Rounded upper back / shoulders
    new THREE.Vector3(0.11, 0.02, 0.0),   // Mid-back & soft belly
    new THREE.Vector3(0.08, -0.18, 0.0),  // Lower lumbar & hips
    new THREE.Vector3(0.02, -0.34, 0.0),  // Smooth rounded baby buttocks dome
  ]);
  const torsoGeo = buildTaperedLoftGeometry(
    torsoSpline,
    (u) => {
      if (u < 0.22) return THREE.MathUtils.lerp(0.088, 0.146, u / 0.22);
      if (u < 0.62) return THREE.MathUtils.lerp(0.146, 0.172, (u - 0.22) / 0.40);
      return THREE.MathUtils.lerp(0.172, 0.155, (u - 0.62) / 0.38);
    },
    (u) => {
      if (u < 0.24) return THREE.MathUtils.lerp(0.090, 0.166, u / 0.24);
      if (u < 0.56) return THREE.MathUtils.lerp(0.166, 0.156, (u - 0.24) / 0.32);
      return THREE.MathUtils.lerp(0.156, 0.164, (u - 0.56) / 0.44);
    },
    52,
    28
  );
  const smoothTorso = new THREE.Mesh(torsoGeo, fetusSkinMat);
  smoothTorso.userData.anatomyLabel = 'Developing Fetus (Natural Curled Fetal Attitude)';
  fetusPivot.add(smoothTorso);

  // Early Embryonic C-Tail (visible Weeks 4–8, smoothly regresses to 0 by Week 10!)
  const embryoTail = new THREE.Mesh(
    buildTaperedLoftGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.04, -0.28, 0),
        new THREE.Vector3(-0.06, -0.34, 0.02),
        new THREE.Vector3(-0.15, -0.26, 0.04),
      ]),
      (u) => THREE.MathUtils.lerp(0.055, 0.016, u),
      (u) => THREE.MathUtils.lerp(0.055, 0.016, u),
      16,
      12
    ),
    fetusSkinMat
  );
  fetusPivot.add(embryoTail);

  // 2. SINGLE-MESH VERTEX-SCULPTED HUMAN BABY HEAD (Smooth Forehead, Orbits, Rosy Cheeks, Button Nose, Lips & Chin!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0.01, 0.52, 0.0);
  headGroup.rotation.z = 0.20; // peaceful chin-tucked fetal flexion
  fetusPivot.add(headGroup);

  const headGeo = buildSculptedFetalHeadGeometry();
  const baseHeadColors = new Float32Array(headGeo.attributes.color.array);
  const headMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.0,
    sheen: 0.36,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color(0xffdcc9),
    emissive: 0x451a0c,
    emissiveIntensity: 0.06,
  });
  const sculptedHead = new THREE.Mesh(headGeo, headMat);
  sculptedHead.userData.anatomyLabel = 'Fetal Cranium (Fontanelles Allow Gentle Molding Through Birth Canal!)';
  headGroup.add(sculptedHead);

  // Smoothly paint soft newborn peach-fuzz hair tint right onto the cranial scalp (zero hard helmet edge!)
  const updateNewbornHairTint = (hairAmt) => {
    const pos = headGeo.attributes.position;
    const col = headGeo.attributes.color;
    const hairR = 0.44, hairG = 0.28, hairB = 0.20;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Softly cover upper & posterior scalp only (never face/forehead!)
      const scalpMask = THREE.MathUtils.smoothstep(y + x * 0.42, 0.07, 0.21);
      const blend = scalpMask * hairAmt * 0.62;
      const br = baseHeadColors[i * 3];
      const bg = baseHeadColors[i * 3 + 1];
      const bb = baseHeadColors[i * 3 + 2];
      col.setXYZ(i, br + (hairR - br) * blend, bg + (hairG - bg) * blend, bb + (hairB - bb) * blend);
    }
    col.needsUpdate = true;
  };

  // Delicate sleeping closed Eyelid lashes & tiny sculpted Ears nestled flush onto the sculpted head!
  [-1, 1].forEach((s) => {
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0055, 8, 16, Math.PI * 0.85), fetusLidMat);
    lid.position.set(-0.208, 0.008, s * 0.076);
    lid.rotation.y = Math.PI / 2 - s * 0.34;
    lid.rotation.z = Math.PI + 0.12;
    headGroup.add(lid);

    // Subtle soft curved baby ear (pinna) tucked cleanly against side of head
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 16, Math.PI * 1.4), fetusSkinMat);
    ear.position.set(0.02, -0.036, s * 0.212);
    ear.rotation.y = s * 0.22;
    ear.rotation.z = -0.25;
    headGroup.add(ear);
  });

  // 3. Soft Subsurface Beating Fetal Heart Glow (~150 BPM) subtly visible over anterior sternum (tucked cleanly inside chest!)
  const fetalHeart = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.46 })
  );
  fetalHeart.position.set(-0.075, 0.15, 0.045);
  fetalHeart.scale.set(0.85, 1.05, 0.65);
  fetalHeart.userData.anatomyLabel = 'Fetal Heart (~140–160 BPM — Beats by Week 6! Foramen Ovale & Ductus Arteriosus Shunts)';
  fetusPivot.add(fetalHeart);

  // 4. SEAMLESS TAPERED CHUBBY ARMS & LEGS WITH SCULPTED TINY HANDS & FEET!
  const limbsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const zS = side * 0.142;

    // Seamless Tapered Arm: Smooth rounded bend at elbow (zero crease!) -> Wrist near Chin!
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.07, 0.23, zS * 0.90),
      new THREE.Vector3(0.02, 0.11, zS * 1.10),
      new THREE.Vector3(-0.06, 0.08, zS * 1.02),
      new THREE.Vector3(-0.155, 0.21, zS * 0.54),
    ]);
    const armGeo = buildTaperedLoftGeometry(
      armCurve,
      (u) => THREE.MathUtils.lerp(0.056, 0.032, u),
      (u) => THREE.MathUtils.lerp(0.054, 0.032, u),
      32,
      16
    );
    const armMesh = new THREE.Mesh(armGeo, fetusSkinMat);

    // Sculpted Tiny Curled Baby Hand + 4 tiny fingers + thumb tucked gently under chin!
    const handGroup = new THREE.Group();
    handGroup.position.set(-0.168, 0.23, zS * 0.48);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.040, 14, 12), fetusSkinMat);
    palm.scale.set(1.05, 0.92, 0.75);
    handGroup.add(palm);
    for (let f = 0; f < 4; f++) {
      const fing = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.019, 4, 6), fetusSkinMat);
      fing.position.set(-0.026, -0.016 + f * 0.012, side * 0.009);
      fing.rotation.z = 1.35;
      handGroup.add(fing);
    }

    // Seamless Tapered Leg: Plump Baby Thigh -> Smooth wide-arc Knee (zero fold!) -> Tapered Calf -> Ankle!
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.05, -0.20, zS * 0.85),
      new THREE.Vector3(-0.06, -0.14, zS * 1.12),
      new THREE.Vector3(-0.165, -0.17, zS * 1.06),
      new THREE.Vector3(-0.145, -0.28, zS * 0.86),
      new THREE.Vector3(-0.08, -0.38, zS * 0.62),
    ]);
    const legGeo = buildTaperedLoftGeometry(
      legCurve,
      (u) => THREE.MathUtils.lerp(0.072, 0.036, u),
      (u) => THREE.MathUtils.lerp(0.068, 0.036, u),
      36,
      18
    );
    const legMesh = new THREE.Mesh(legGeo, fetusSkinMat);

    // Sculpted Little Baby Foot with rounded heel & 4 tiny toes!
    const footGroup = new THREE.Group();
    footGroup.position.set(-0.105, -0.40, zS * 0.56);
    footGroup.rotation.z = 0.25;
    const footSole = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.064, 6, 10), fetusSkinMat);
    footSole.rotation.z = Math.PI / 2;
    footSole.scale.set(1.0, 0.82, 0.85);
    footGroup.add(footSole);
    for (let t = 0; t < 4; t++) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), fetusSkinMat);
      toe.position.set(-0.052, -0.004, -0.018 + t * 0.012);
      footGroup.add(toe);
    }

    limbsGroup.add(armMesh, handGroup, legMesh, footGroup);
  });
  fetusPivot.add(limbsGroup);

  // Exact local Belly Button (Umbilicus) marker inside fetusPivot so the Umbilical Cord ALWAYS stays glued to baby's belly!
  const umbilicusLocal = new THREE.Object3D();
  umbilicusLocal.position.set(-0.08, -0.05, 0.02);
  fetusPivot.add(umbilicusLocal);

  // 5. DYNAMICALLY ATTACHED 3-VESSEL UMBILICAL CORD ("AVA": 1 Red Vein + 2 Blue Arteries in Wharton's Jelly!)
  const cordJellyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.2,
    clearcoat: 0.4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const cordVeinMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.3 });
  const cordArtMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32 });

  let cordCurve = new THREE.CatmullRomCurve3([
    placentaAnchor.clone(),
    new THREE.Vector3(-0.34, 0.06, 0.14),
    new THREE.Vector3(-0.18, -0.10, 0.12),
    new THREE.Vector3(-0.04, -0.07, 0.02),
  ]);
  const cordJelly = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 28, 0.040, 12, false), cordJellyMat);
  const cordVein = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 28, 0.015, 8, false), cordVeinMat);
  const cordArt = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 28, 0.011, 8, false), cordArtMat);
  cordJelly.userData.anatomyLabel = 'Umbilical Cord ("AVA": 2 Blue Arteries + 1 Red Oxygenated Vein in Wharton\'s Jelly!)';
  wombGroup.add(cordJelly, cordVein, cordArt);

  const rebuildDynamicCord = () => {
    fetusPivot.updateMatrix();
    const bellyInWomb = umbilicusLocal.position.clone().applyMatrix4(fetusPivot.matrix);
    const mid1 = new THREE.Vector3().lerpVectors(placentaAnchor, bellyInWomb, 0.36);
    mid1.x -= 0.10;
    mid1.z += 0.14;
    const mid2 = new THREE.Vector3().lerpVectors(placentaAnchor, bellyInWomb, 0.72);
    mid2.y -= 0.06;
    mid2.z += 0.12;
    cordCurve = new THREE.CatmullRomCurve3([placentaAnchor.clone(), mid1, mid2, bellyInWomb]);

    // Build helical offset artery curve twisting gently around the central vein!
    const artPts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const pt = cordCurve.getPointAt(u);
      const ang = u * Math.PI * 6;
      artPts.push(new THREE.Vector3(pt.x + Math.cos(ang) * 0.018, pt.y + Math.sin(ang) * 0.018, pt.z + Math.sin(ang) * 0.012));
    }
    const artCurve = new THREE.CatmullRomCurve3(artPts);

    cordJelly.geometry.dispose();
    cordVein.geometry.dispose();
    cordArt.geometry.dispose();
    cordJelly.geometry = new THREE.TubeGeometry(cordCurve, 28, 0.038, 12, false);
    cordVein.geometry = new THREE.TubeGeometry(cordCurve, 28, 0.014, 8, false);
    cordArt.geometry = new THREE.TubeGeometry(artCurve, 28, 0.010, 8, false);
  };

  const cordPulses = [];
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  for (let i = 0; i < 6; i++) {
    const pm = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), pulseMat);
    wombGroup.add(pm);
    cordPulses.push({ mesh: pm, phase: i / 6 });
  }

  // Clean Perimeter Clinical Pins for Weeks 4–40 (ZERO overlap over baby's face!)
  addPin(gestationGroup, 'Placenta (O₂, Nutrients & Maternal IgG)', [-1.25, 0.88, 0.16], '#9f1239', 'Spongy vascular exchange organ delivering maternal O₂, glucose & IgG antibodies while removing fetal CO₂ — maternal & fetal blood NEVER mix!');
  addPin(gestationGroup, 'Umbilical Cord ("AVA": 2 Blue Arteries · 1 Red Vein)', [-1.26, 0.06, 0.18], '#e11d48', 'Exam Trap: The single Red Umbilical VEIN carries OXYGENATED blood TO the baby; 2 Blue Umbilical ARTERIES return deoxygenated blood to the Placenta!');
  addPin(gestationGroup, 'Beating Fetal Heart (~150 BPM)', [1.22, 0.42, 0.20], '#dc2626', 'Starts beating at Week 5–6! Bypasses non-breathing fetal lungs via Foramen Ovale & Ductus Arteriosus (which close at first breath!).');
  addPin(gestationGroup, 'Open-Cutaway Gravid Uterus & Amniotic Sac', [1.24, -0.36, 0.18], '#0284c7', 'Sterile amniotic fluid cushions the growing fetus, maintains temperature, prevents cord compression & lets the baby practice breathing/swallowing!');
  addPin(gestationGroup, 'Cervix (Dilates to 10 cm) & Real CT Female Pelvis', [0.02, -1.36, 0.20], '#9333ea', 'At Weeks 32–40 the baby rotates head-down (Cephalic Vertex) into the real NIH CT Female Pelvis; Oxytocin dilates the Cervix to 10 cm for delivery!');

  const getStageForWeek = (wk) => {
    if (wk <= 3) return PREGNANCY_STAGES[0];
    if (wk <= 9) return PREGNANCY_STAGES[1];
    if (wk <= 16) return PREGNANCY_STAGES[2];
    if (wk <= 25) return PREGNANCY_STAGES[3];
    if (wk <= 35) return PREGNANCY_STAGES[4];
    return PREGNANCY_STAGES[5];
  };

  let lastCordWeek = -1;
  const applyWeekMorph = (wk) => {
    const isFert = wk <= 3;
    fertGroup.visible = isFert;
    gestationGroup.visible = !isFert;
    if (isFert) return;

    const t = THREE.MathUtils.clamp((wk - 4) / 36, 0, 1);

    // Womb grows smoothly from small early pelvic sac -> full-term gravid uterus
    const wombSc = 0.62 + t * 0.48;
    wombGroup.scale.setScalar(wombSc);
    wombGroup.position.y = -0.32 + t * 0.44;

    // Realistic Embryo -> Full-Term Fetus size progression (keeps early embryo clearly visible too!)
    const fSc = 0.44 + t * 0.66;
    fetusPivot.scale.setScalar(fSc);

    // Early embryonic features: larger head-to-body ratio early on, C-tail regresses by Week 10, limbs sprout Weeks 5–13!
    const headRatio = 1.18 - t * 0.22;
    headGroup.scale.setScalar(headRatio);
    const limbGrow = THREE.MathUtils.clamp((wk - 4.5) / 8.5, 0.20, 1.0);
    limbsGroup.scale.setScalar(limbGrow);
    embryoTail.visible = wk < 9.5;
    embryoTail.scale.setScalar(Math.max(0.01, 1.0 - THREE.MathUtils.smoothstep(wk, 5.5, 9.5)));

    // Soft newborn scalp hair tint fades in gently from Week 24 -> 40 (no sharp helmet edge!)
    const hairAmt = THREE.MathUtils.smoothstep(wk, 22, 36);
    if (Math.abs(wk - lastCordWeek) > 0.15) {
      updateNewbornHairTint(hairAmt);
    }

    // Yolk Sac nourishes early embryo (Weeks 4–11) then regresses as Placenta matures!
    yolkSac.visible = wk < 12;
    placentaGroup.scale.setScalar(0.68 + t * 0.42);

    // Classic Cephalic Version: Around Weeks 31–37, baby naturally rotates HEAD-DOWN (180° flip) toward the birth canal!
    const flipT = THREE.MathUtils.smoothstep(wk, 31, 37);
    fetusPivot.rotation.z = flipT * Math.PI;
    fetusPivot.position.set(0.10 - flipT * 0.08, -0.02 - flipT * 0.06, -0.06);

    // Cervix dilates 0 -> 10 cm at Weeks 37–40!
    const dilate = 1.0 + THREE.MathUtils.smoothstep(wk, 37, 40) * 1.38;
    cervixRing.scale.set(dilate, dilate, 1.0);

    // Re-anchor dynamic 3-vessel Umbilical Cord whenever week changes noticeably so it NEVER detaches from belly button!
    if (Math.abs(wk - lastCordWeek) > 0.15) {
      lastCordWeek = wk;
      rebuildDynamicCord();
    }
  };

  applyWeekMorph(state.week);

  const setParams = (params) => {
    if (typeof params.week === 'number') {
      state.week = THREE.MathUtils.clamp(params.week, 1, 40);
      applyWeekMorph(state.week);
    }
    if (typeof params.playing === 'boolean') state.playing = params.playing;
  };

  const _tmpPos = new THREE.Vector3();
  const _tmpTan = new THREE.Vector3();

  const update = (time, dt) => {
    if (gestationGroup.visible && !pelvisStarted) ensurePelvisLoaded();

    if (state.playing) {
      const speed = state.week <= 3 ? 0.45 : 1.85;
      state.week += dt * speed;
      if (state.week > 40.5) state.week = 1.0;
      applyWeekMorph(state.week);
    }

    if (fertGroup.visible) {
      const stepFloat = (time * 0.75) % stagesMeshes.length;
      const idx = Math.floor(stepFloat);
      const targetStage = stagesMeshes[idx];
      if (targetStage) {
        activeRing.position.lerp(new THREE.Vector3(targetStage.position.x, targetStage.position.y, targetStage.position.z + 0.05), Math.min(1, dt * 8));
        activeRing.scale.setScalar(1.0 + Math.sin(time * 6) * 0.07);
      }

      stagesMeshes.forEach((st, i) => {
        if (i >= 4 && i <= 7) st.rotation.z = Math.sin(time * 0.6 + i) * 0.18;
      });

      hcgDots.forEach((h) => {
        h.phase = (h.phase + dt * 0.55) % 1.0;
        const r = 0.14 + h.phase * 0.24;
        h.mesh.position.set(Math.cos(h.angle) * r + 0.05, Math.sin(h.angle) * r, 0.06);
        h.mesh.scale.setScalar(1.0 - h.phase * 0.6);
      });

      spermSwimmers.forEach((s) => {
        s.tailSegs.forEach((piv, segIdx) => {
          piv.rotation.z = Math.sin(time * 18 - segIdx * 0.9 + s.phaseOffset) * (0.22 + segIdx * 0.05);
        });

        if (s.mode === 'cervix_up') {
          s.u = (s.u + dt * 0.22) % 1.0;
          cervixUpCurve.getPointAt(s.u, _tmpPos);
          cervixUpCurve.getTangentAt(s.u, _tmpTan);
          const angle = Math.atan2(_tmpTan.y, _tmpTan.x);
          const sideX = -_tmpTan.y;
          const sideY = _tmpTan.x;
          s.group.position.set(
            _tmpPos.x + sideX * s.lateralOffset,
            _tmpPos.y + sideY * s.lateralOffset,
            0.09 + Math.sin(time * 3 + s.phaseOffset) * 0.015
          );
          s.group.rotation.z = angle;
        } else {
          const nudge = Math.sin(time * 5 + s.phaseOffset) * 0.014;
          s.group.position.set(
            s.basePos.x + Math.cos(s.rotZ) * nudge,
            s.basePos.y + Math.sin(s.rotZ) * nudge,
            s.basePos.z
          );
        }
      });
    }

    if (gestationGroup.visible) {
      const hb = 1.0 + Math.pow(Math.max(0, Math.sin(time * Math.PI * 2.5)), 4) * 0.26;
      fetalHeart.scale.setScalar(hb);
      // Gentle living breathing bob inside amniotic fluid
      headGroup.rotation.z = 0.22 + Math.sin(time * 1.4) * 0.035;
      cordPulses.forEach((p) => {
        p.phase = (p.phase + dt * 0.45) % 1.0;
        cordCurve.getPointAt(p.phase, p.mesh.position);
      });
    }
  };

  const getTelemetry = () => {
    const wk = Math.min(40, Math.max(1, Math.round(state.week)));
    const st = getStageForWeek(wk);
    return {
      week: wk,
      stageTitle: st.title,
      trimester: st.trimester,
      size: st.size,
      playing: state.playing,
    };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.06, -0.06, 6.45], target: [0.04, -0.06, 0] },
  };
}
