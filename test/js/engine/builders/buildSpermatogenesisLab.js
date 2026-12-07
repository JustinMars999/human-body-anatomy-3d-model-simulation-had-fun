import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

/**
 * Helper: Build a detailed anatomical 3D Spermatozoon pointing UP (+Y) or along +X
 * with Acrosome Cap, Nucleus Head, Helical Mitochondrial Midpiece & Articulated Undulating Flagellum!
 */
function buildDetailedSpermatozoon(scale = 1.0, pointingDown = true) {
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
    emissiveIntensity: 0.24,
    roughness: 0.18,
    clearcoat: 0.65,
  });
  const midMat = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.25,
    roughness: 0.28,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x2563eb,
    emissiveIntensity: 0.18,
    roughness: 0.32,
  });

  // Head pointing along +Y (if pointingDown=false, head is UP & tail hangs DOWN; if pointingDown=true, rotated below)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), headMat);
  head.scale.set(0.76, 1.48, 0.62);
  g.add(head);

  // Golden Acrosome Cap covering the tip of the head
  const acro = new THREE.Mesh(new THREE.SphereGeometry(0.054, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), acrosomeMat);
  acro.scale.set(0.78, 1.50, 0.64);
  acro.position.y = 0.005;
  g.add(acro);

  // Orange Mitochondrial Midpiece (ATP powerhouse!)
  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.017, 0.095, 12), midMat);
  mid.position.y = -0.108;
  g.add(mid);

  // Articulated 5-segment Flagellum hanging along -Y
  const tailSegs = [];
  let prev = g;
  for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group();
    pivot.position.y = i === 0 ? -0.155 : -0.072;
    const rTop = 0.013 * (1 - i * 0.14);
    const rBot = 0.013 * (1 - (i + 1) * 0.14);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.003, rTop), Math.max(0.0025, rBot), 0.078, 8), tailMat);
    seg.position.y = -0.038;
    pivot.add(seg);
    prev.add(pivot);
    tailSegs.push(pivot);
    prev = pivot;
  }

  if (!pointingDown) {
    // Rotate so head points toward +X and tail trails toward -X (useful for radial lumen placement)
    g.rotation.z = -Math.PI / 2;
  }
  g.scale.setScalar(scale);
  g.userData.anatomyLabel = 'Mature Spermatozoon (Acrosome Cap · 23 Haploid Chromosomes · Mitochondrial Midpiece · Motile Flagellum)';
  return { group: g, tailSegs };
}

/**
 * Helper: Build a translucent diploid or haploid Germ Cell sphere with visible internal 3D chromosomes!
 */
function buildGermCell(radius, cellHex, chromoCount = 2, isPairedX = true, label = '') {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: cellHex,
      roughness: 0.24,
      clearcoat: 0.45,
      transparent: true,
      opacity: 0.62,
    })
  );
  const nuc = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.62, 16, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0xf5f3ff,
      roughness: 0.3,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  g.add(outer, nuc);

  const chromoMats = [
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.3 }),
  ];

  for (let i = 0; i < chromoCount; i++) {
    const mat = chromoMats[i % 2];
    const xOff = chromoCount === 1 ? 0 : (i - (chromoCount - 1) / 2) * (radius * 0.46);
    const bar1 = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.075, radius * 0.32, 4, 8), mat);
    bar1.position.set(xOff, 0, radius * 0.14);
    bar1.rotation.z = isPairedX ? 0.38 : 0.18;
    g.add(bar1);
    if (isPairedX) {
      const bar2 = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.075, radius * 0.32, 4, 8), mat);
      bar2.position.set(xOff, 0, radius * 0.14);
      bar2.rotation.z = -0.38;
      g.add(bar2);
    }
  }

  g.userData.anatomyLabel = label;
  return g;
}

/**
 * Helper: Build a crisp 3D emerald flow arrow between two 3D points (for Meiosis I & II pedigree!)
 */
function buildFlowArrow(fromArr, toArr, color = 0x10b981) {
  const from = new THREE.Vector3(...fromArr);
  const to = new THREE.Vector3(...toArr);
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.22, roughness: 0.35 });

  const shaftLen = Math.max(0.02, len - 0.065);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, shaftLen, 8), mat);
  shaft.position.y = shaftLen / 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.072, 10), mat);
  cone.position.y = shaftLen + 0.03;
  g.add(shaft, cone);

  g.position.copy(from);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return g;
}

/**
 * Clinical 3D Spermatogenesis & Meiosis Simulator
 * Faithfully combines all 3 medical-school textbook scales side-by-side:
 *  - LEFT: Cutaway Testis (Tunica Albuginea, Lobules, Coiled Seminiferous Tubules, Rete Testis, Epididymis & Spermatic Cord)
 *  - CENTER: Magnified 3D Seminiferous Tubule Cross-Section (Basement Membrane, Leydig Cells, Sertoli Nurse Cells,
 *    Spermatogonia -> Primary/Secondary Spermatocytes -> Spermatids -> Motile Mature Spermatozoa in central Lumen!)
 *  - RIGHT: 3D Meiosis I & II Cell-Division Cascade (2n -> 2n -> 2×n -> 4×n -> 4 Mature Spermatozoa!)
 */
export function buildSpermatogenesisLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'SpermatogenesisLabRoot';

  const state = {
    focus: 'overview', // 'overview' | 'testis' | 'tubule' | 'meiosis'
    playing: true,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // ZONE 1 (LEFT, X = -1.78): CUTAWAY TESTIS, RETE TESTIS, EPIDIDYMIS & SPERMATIC CORD!
  // =========================================================================
  const testisGroup = new THREE.Group();
  testisGroup.position.set(-1.78, -0.06, 0);
  root.add(testisGroup);

  const tunicaMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1e4e8,
    roughness: 0.34,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });
  const testisInteriorMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbd3c6,
    roughness: 0.48,
  });
  const tubuleCoilMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5a998,
    roughness: 0.42,
    clearcoat: 0.12,
  });
  const epididymisMat = new THREE.MeshPhysicalMaterial({
    color: 0xd98a9c,
    roughness: 0.38,
    clearcoat: 0.16,
  });
  const vasMat = new THREE.MeshPhysicalMaterial({
    color: 0xc084fc,
    roughness: 0.36,
    clearcoat: 0.16,
  });

  // Back hemisphere shell of ovoid Testis (cutaway open toward +Z!)
  const testisBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 30, 22, Math.PI, Math.PI, 0, Math.PI),
    tunicaMat
  );
  testisBack.scale.set(0.76, 1.08, 0.72);
  testisBack.position.set(0.08, -0.14, 0);
  testisBack.userData.anatomyLabel = 'Testis — Tunica Albuginea Capsule (Site of Spermatogenesis & Testosterone Synthesis)';
  testisGroup.add(testisBack);

  // Cutaway flat face + white fibrous rim
  const testisFace = new THREE.Mesh(new THREE.CircleGeometry(0.54, 32), testisInteriorMat);
  testisFace.scale.set(0.74, 1.05, 1);
  testisFace.position.set(0.08, -0.14, 0.01);
  testisGroup.add(testisFace);

  const tunicaRim = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.036, 12, 36), tunicaMat);
  tunicaRim.scale.set(0.74, 1.05, 0.75);
  tunicaRim.position.set(0.08, -0.14, 0.012);
  testisGroup.add(tunicaRim);

  // Radial Fibrous Septa dividing Testis into distinct Lobules
  [-0.55, -0.18, 0.20, 0.58].forEach((ang) => {
    const sept = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.016, 0.025),
      tunicaMat
    );
    sept.position.set(0.08 + Math.cos(ang) * 0.14, -0.14 + Math.sin(ang) * 0.18, 0.025);
    sept.rotation.z = ang;
    testisGroup.add(sept);
  });

  // Tightly Coiled Seminiferous Tubules packed inside each Lobule!
  for (let lob = 0; lob < 5; lob++) {
    const baseAngle = -0.95 + lob * 0.46;
    const pts = [];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      const r = 0.08 + t * 0.31;
      const wiggle = Math.sin(k * 2.2) * 0.16;
      const a = baseAngle + wiggle;
      pts.push(new THREE.Vector3(0.02 + Math.cos(a) * r * 0.92, -0.14 + Math.sin(a) * r * 1.28, 0.04 + (k % 2 ? 0.015 : 0)));
    }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.022, 8, false), tubuleCoilMat);
    coil.userData.anatomyLabel = 'Coiled Seminiferous Tubules (~250 Lobules; Total Length ~500 Meters of Sperm-Producing Tubules!)';
    testisGroup.add(coil);
  }

  // Rete Testis anastomosing network along posterior mediastinum
  const reteMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.4 });
  for (let i = 0; i < 4; i++) {
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.34 + i * 0.14, 0.045),
      new THREE.Vector3(-0.04, -0.26 + i * 0.13, 0.052),
      new THREE.Vector3(-0.16, -0.16 + i * 0.12, 0.045),
    ]);
    const rm = new THREE.Mesh(new THREE.TubeGeometry(rc, 12, 0.016, 7, false), reteMat);
    rm.userData.anatomyLabel = 'Rete Testis (Collects Sperm From Seminiferous Tubules Into Efferent Ductules)';
    testisGroup.add(rm);
  }

  // Sculpted C-Shaped Epididymis (Head -> Body -> Tail wrapping posterosuperiorly around Testis!)
  const epiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.50, 0.02),   // Caput (Head)
    new THREE.Vector3(-0.26, 0.44, 0.02),  // Upper Corpus
    new THREE.Vector3(-0.42, 0.06, 0.02),  // Mid Corpus (Body)
    new THREE.Vector3(-0.36, -0.44, 0.02), // Lower Corpus
    new THREE.Vector3(-0.12, -0.74, 0.02), // Cauda (Tail — Sperm Storage & Maturation!)
  ]);
  const epiMesh = new THREE.Mesh(new THREE.TubeGeometry(epiCurve, 36, 0.115, 14, false), epididymisMat);
  epiMesh.userData.anatomyLabel = 'Epididymis (Head, Body & Tail — Sperm Gain Motility & Storage Over ~12 Days!)';
  testisGroup.add(epiMesh);

  // Ascending Vas Deferens & Spermatic Cord (Testicular Artery + Pampiniform Venous Plexus!)
  const vasCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, -0.74, 0.02),
    new THREE.Vector3(-0.48, -0.58, -0.04),
    new THREE.Vector3(-0.52, 0.05, -0.05),
    new THREE.Vector3(-0.36, 0.72, -0.04),
    new THREE.Vector3(-0.16, 1.08, -0.02),
  ]);
  const vasMesh = new THREE.Mesh(new THREE.TubeGeometry(vasCurve, 32, 0.042, 10, false), vasMat);
  vasMesh.userData.anatomyLabel = 'Vas Deferens / Spermatic Cord (Transports Mature Sperm to Ejaculatory Duct!)';
  testisGroup.add(vasMesh);

  // Red Testicular Artery & Blue Pampiniform Venous Plexus twining up Spermatic Cord
  const artPts = [];
  const veinPts = [];
  for (let i = 0; i <= 20; i++) {
    const u = 0.48 + (i / 20) * 0.52;
    const p = vasCurve.getPointAt(u);
    artPts.push(new THREE.Vector3(p.x + 0.055 + Math.sin(i * 1.4) * 0.018, p.y, p.z + 0.02));
    veinPts.push(new THREE.Vector3(p.x - 0.055 + Math.cos(i * 1.5) * 0.022, p.y, p.z + 0.025));
  }
  const artMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(artPts), 24, 0.018, 7, false), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
  const veinMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(veinPts), 24, 0.022, 7, false), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 }));
  veinMesh.userData.anatomyLabel = 'Pampiniform Venous Plexus (Counter-Current Heat Exchanger Keeping Testes ~35°C for Optimal Sperm!)';
  testisGroup.add(artMesh, veinMesh);

  // Protruding Seminiferous Tubule uncoiling cleanly outside the Testis (stops BEFORE the magnified ring with zero overlap!)
  const zoomTubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, -0.06, 0.04),
    new THREE.Vector3(0.50, -0.04, 0.05),
    new THREE.Vector3(0.62, -0.02, 0.05),
  ]);
  const zoomTube = new THREE.Mesh(new THREE.TubeGeometry(zoomTubeCurve, 14, 0.036, 10, false), tubuleCoilMat);
  // Small purple cross-section cap at the tip of the uncoiled tubule showing the exact slice being magnified!
  const zoomTipRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 18), new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.35 }));
  zoomTipRing.position.set(0.62, -0.02, 0.05);
  zoomTipRing.rotation.y = Math.PI / 2;
  testisGroup.add(zoomTube, zoomTipRing);

  // Clean Translucent Magnifier Zoom Rays fanning from the tubule tip (-1.16) to the magnified Cross-Section (-0.02)!
  const zoomLinesMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.6 });
  const zoomTopGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.15, 0.01, 0.05),
    new THREE.Vector3(-0.34, 0.76, 0.08),
  ]);
  const zoomBotGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.15, -0.05, 0.05),
    new THREE.Vector3(-0.34, -0.80, 0.08),
  ]);
  root.add(new THREE.Line(zoomTopGeo, zoomLinesMat), new THREE.Line(zoomBotGeo, zoomLinesMat));

  // =========================================================================
  // ZONE 2 (CENTER, X = -0.02): MAGNIFIED 3D SEMINIFEROUS TUBULE CROSS-SECTION!
  // =========================================================================
  const tubuleGroup = new THREE.Group();
  tubuleGroup.position.set(-0.02, -0.02, 0.06);
  root.add(tubuleGroup);

  // Outer Cylindrical Tubule Wall (Basement Membrane & Peritubular Myoid Layer!)
  const bmMat = new THREE.MeshPhysicalMaterial({
    color: 0x9333ea,
    roughness: 0.36,
    clearcoat: 0.2,
    side: THREE.DoubleSide,
  });
  const wallBackMat = new THREE.MeshPhysicalMaterial({
    color: 0xede9fe,
    roughness: 0.48,
  });
  const lumenMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdf4ff,
    roughness: 0.32,
  });

  // Outer 3D cylinder sleeve (gives true 3D tubule depth when orbiting!)
  const outerSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.38, 42, 1, true), bmMat);
  outerSleeve.rotation.x = Math.PI / 2;
  outerSleeve.position.z = -0.19;
  outerSleeve.userData.anatomyLabel = 'Seminiferous Tubule — Basement Membrane & Myoid Cells';
  tubuleGroup.add(outerSleeve);

  // Front circular cross-section stroma disc + crisp purple Basement Membrane ring
  const sectionDisc = new THREE.Mesh(new THREE.CircleGeometry(0.81, 42), wallBackMat);
  sectionDisc.position.z = -0.01;
  const bmRing = new THREE.Mesh(new THREE.TorusGeometry(0.825, 0.042, 14, 48), bmMat);
  bmRing.position.z = 0.0;
  bmRing.userData.anatomyLabel = 'Basement Membrane (Basal Lamina Anchoring Spermatogonia & Sertoli Cells)';

  // Central Fluid-Filled Lumen Disc (where mature sperm tails whip freely!)
  const lumenDisc = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), lumenMat);
  lumenDisc.position.z = 0.006;
  lumenDisc.userData.anatomyLabel = 'Lumen of Seminiferous Tubule (Mature Spermatozoa Released Here via Spermiation!)';
  tubuleGroup.add(sectionDisc, bmRing, lumenDisc);

  // Interstitial LEYDIG CELLS nestled outside the Basement Membrane (LH -> Testosterone!)
  const leydigMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    clearcoat: 0.3,
  });
  const leydigPositions = [
    [-0.74, 0.56, 0.02],
    [-0.82, 0.44, 0.02],
    [0.72, 0.58, 0.02],
    [0.76, -0.54, 0.02],
    [-0.72, -0.58, 0.02],
  ];
  const leydigMeshes = [];
  leydigPositions.forEach(([lx, ly, lz]) => {
    const lc = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), leydigMat);
    lc.scale.set(1.2, 0.85, 0.65);
    lc.position.set(lx, ly, lz);
    lc.userData.anatomyLabel = 'Interstitial Leydig Cells (LH Stimulates Testosterone Production Required for Spermatogenesis!)';
    tubuleGroup.add(lc);
    leydigMeshes.push(lc);
  });

  // 6 Sculpted Warm-Peach Radial SERTOLI NURSE CELLS evenly spaced at 0°, 60°, 120°, 180°, 240°, 300°!
  // Every germ cell sits cleanly in the 6 open radial bays BETWEEN Sertoli columns — ZERO overlap!
  const sertoliMat = new THREE.MeshPhysicalMaterial({
    color: 0xfdba74,
    emissive: 0x9a3412,
    emissiveIntensity: 0.10,
    roughness: 0.36,
    clearcoat: 0.16,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sert = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 6, 12), sertoliMat);
    sert.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.025);
    sert.rotation.z = a - Math.PI / 2;
    sert.scale.set(1.0, 1.0, 0.52);
    sert.userData.anatomyLabel = 'Sertoli Nurse Cell (FSH Target · Blood-Testis Barrier · Secretes ABP & Inhibin B!)';
    const sn = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
    sn.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.056);
    tubuleGroup.add(sert, sn);
  }

  // CONCENTRIC GERM CELL RINGS — Placed cleanly inside the 6 bays (30°, 90°, 150°, 210°, 270°, 330°) BETWEEN Sertoli Cells!
  const animatedSperm = [];
  for (let bay = 0; bay < 6; bay++) {
    const midA = ((bay + 0.5) / 6) * Math.PI * 2; // exact center between two Sertoli columns!

    // Ring 1 (Outer, R = 0.70): Spermatogonium (2n = 46 stem cell against Basement Membrane)
    const sg = buildGermCell(0.060, 0x60a5fa, 2, true, 'Spermatogonium (2n = 46 · Mitotic Stem Cell Along Basement Membrane)');
    sg.position.set(Math.cos(midA) * 0.70, Math.sin(midA) * 0.70, 0.048);
    tubuleGroup.add(sg);

    // Ring 2 (Middle-Outer, R = 0.55): Primary Spermatocyte (2n = 46 — largest germ cell!)
    const ps = buildGermCell(0.072, 0xf472b6, 2, true, 'Primary Spermatocyte (2n = 46 · Largest Cell — Undergoes Meiosis I!)');
    ps.position.set(Math.cos(midA) * 0.55, Math.sin(midA) * 0.55, 0.054);
    tubuleGroup.add(ps);

    // Ring 3 (Middle-Inner, R = 0.42): Pair of Secondary Spermatocytes (n = 23 haploid!)
    [-0.17, 0.17].forEach((dA) => {
      const ss = buildGermCell(0.048, 0xa855f7, 1, true, 'Secondary Spermatocyte (n = 23 Haploid · Rapidly Undergoes Meiosis II!)');
      ss.position.set(Math.cos(midA + dA) * 0.42, Math.sin(midA + dA) * 0.42, 0.052);
      tubuleGroup.add(ss);
    });

    // Ring 4 (Inner Rim, R = 0.32): Round Spermatid (n = 23)
    const st = buildGermCell(0.036, 0xc084fc, 1, false, 'Spermatid (n = 23 · Sheds Residual Cytoplasm & Grows Flagellum via Spermiogenesis!)');
    st.position.set(Math.cos(midA) * 0.32, Math.sin(midA) * 0.32, 0.048);
    tubuleGroup.add(st);

    // Central Lumen (R = 0.24): Mature Spermatozoon with head embedded toward Sertoli wall & tail whipping into Lumen!
    const sp = buildDetailedSpermatozoon(0.54, false);
    sp.group.position.set(Math.cos(midA) * 0.245, Math.sin(midA) * 0.245, 0.058);
    sp.group.rotation.z = midA - Math.PI / 2;
    tubuleGroup.add(sp.group);
    animatedSperm.push({ ...sp, phaseOffset: bay * 1.05 });
  }

  // =========================================================================
  // ZONE 3 (RIGHT, X = +1.74): 3D MEIOSIS I & II CELL-DIVISION CASCADE!
  // =========================================================================
  const meiosisGroup = new THREE.Group();
  meiosisGroup.position.set(1.74, 0.04, 0.04);
  root.add(meiosisGroup);

  // Subtle frosted clinical backing panel behind the Meiosis pedigree for crisp visual separation
  const cardBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 2.38),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.6, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
  );
  cardBack.position.set(0, -0.02, -0.14);
  meiosisGroup.add(cardBack);

  // Level 1: Spermatogonium (2n = 46)
  const mSg = buildGermCell(0.125, 0x60a5fa, 2, true, '1. Spermatogonium (2n = 46) — Divides by Mitosis to Maintain Stem Pool & Make Primary Spermatocytes!');
  mSg.position.set(0, 0.94, 0);
  meiosisGroup.add(mSg);
  meiosisGroup.add(buildFlowArrow([0, 0.80, 0], [0, 0.66, 0], 0x10b981));

  // Level 2: Primary Spermatocyte (2n = 46)
  const mPs = buildGermCell(0.142, 0xf472b6, 2, true, '2. Primary Spermatocyte (2n = 46) — Enters Meiosis I (Crossing-Over Creates Genetic Diversity!)');
  mPs.position.set(0, 0.50, 0);
  meiosisGroup.add(mPs);

  // Meiosis I arrows (1 Primary -> 2 Secondary Spermatocytes!)
  meiosisGroup.add(buildFlowArrow([-0.05, 0.36, 0], [-0.30, 0.20, 0], 0x10b981));
  meiosisGroup.add(buildFlowArrow([0.05, 0.36, 0], [0.30, 0.20, 0], 0x10b981));

  // Level 3: 2 Secondary Spermatocytes (n = 23)
  [-0.32, 0.32].forEach((sx) => {
    const mSs = buildGermCell(0.112, 0xa855f7, 1, true, '3. Secondary Spermatocyte (n = 23 Haploid) — Product of Meiosis I (Reduction Division!)');
    mSs.position.set(sx, 0.08, 0);
    meiosisGroup.add(mSs);
  });

  // Meiosis II arrows (2 Secondary -> 4 Haploid Spermatids!)
  const tidX = [-0.51, -0.17, 0.17, 0.51];
  meiosisGroup.add(buildFlowArrow([-0.35, -0.04, 0], [tidX[0], -0.22, 0], 0x10b981));
  meiosisGroup.add(buildFlowArrow([-0.28, -0.04, 0], [tidX[1], -0.22, 0], 0x10b981));
  meiosisGroup.add(buildFlowArrow([0.28, -0.04, 0], [tidX[2], -0.22, 0], 0x10b981));
  meiosisGroup.add(buildFlowArrow([0.35, -0.04, 0], [tidX[3], -0.22, 0], 0x10b981));

  // Level 4: 4 Round Spermatids (n = 23)
  tidX.forEach((tx) => {
    const mTid = buildGermCell(0.088, 0xc084fc, 1, false, '4. Haploid Spermatid (n = 23) — Product of Meiosis II; Differentiates via Spermiogenesis!');
    mTid.position.set(tx, -0.32, 0);
    meiosisGroup.add(mTid);
    meiosisGroup.add(buildFlowArrow([tx, -0.42, 0], [tx, -0.56, 0], 0x0ea5e9));
  });

  // Level 5: 4 Mature Spermatozoa with Acrosome Cap, Head, Mitochondrial Midpiece & Undulating Tail!
  tidX.forEach((tx, idx) => {
    const sp = buildDetailedSpermatozoon(0.95, true);
    sp.group.position.set(tx, -0.66, 0.02);
    meiosisGroup.add(sp.group);
    animatedSperm.push({ ...sp, phaseOffset: idx * 1.4 });
  });

  // --- CLEAN, NON-OVERLAPPING CLICKABLE 3D CLINICAL PINS ---
  addPin(root, 'Cutaway Testis · Seminiferous Tubules & Epididymis', [-1.82, 1.18, 0.14], '#db2777', 'Each testis holds ~250 lobules packed with coiled Seminiferous Tubules (~500 m total!). Sperm mature & gain motility in the Epididymis and travel up the Vas Deferens ("SEVEN UP")!');
  addPin(root, 'Sertoli Cells (FSH) & Leydig Cells (LH → Testosterone)', [-0.02, 1.06, 0.18], '#ea580c', 'Endocrine Control: Pituitary FSH stimulates Sertoli Nurse Cells (Blood-Testis Barrier, ABP & Inhibin B), while LH stimulates interstitial Leydig Cells to secrete Testosterone!');
  addPin(root, 'Seminiferous Tubule Lumen (Mature Sperm Release)', [-0.02, -1.06, 0.18], '#7c3aed', 'Germ cells mature inward from Basement Membrane → Lumen over 64–74 days (35°C optimal temperature via Pampiniform Plexus). Mature sperm release into the Lumen via Spermiation!');
  addPin(root, 'Meiosis I & II Cascade (1×2n → 4 Haploid Sperm!)', [1.74, 1.24, 0.16], '#059669', 'Spermatogonium (2n=46) → Mitosis → Primary Spermatocyte (2n) → Meiosis I → 2 Secondary Spermatocytes (n=23) → Meiosis II → 4 Spermatids (n) → Spermiogenesis → 4 Motile Spermatozoa!');
  addPin(root, 'Sperm Anatomy: Acrosome · Nucleus · Mitochondria · Tail', [1.74, -1.06, 0.16], '#0284c7', 'Golgi forms the Acrosome Cap (hydrolytic enzymes for egg penetration), Nucleus packs 23 paternal chromosomes, helical Mitochondria in the Midpiece make ATP, and Flagellum propels the sperm!');

  const getCameraForFocus = (focus) => {
    if (focus === 'testis') return { pos: [-1.72, -0.04, 3.65], target: [-1.78, -0.06, 0] };
    if (focus === 'tubule') return { pos: [0.0, -0.10, 3.45], target: [-0.02, -0.10, 0.04] };
    if (focus === 'meiosis') return { pos: [1.74, -0.06, 4.15], target: [1.74, -0.06, 0.04] };
    return { pos: [0.02, -0.08, 6.85], target: [0.0, -0.08, 0] };
  };

  const setParams = (params) => {
    if (typeof params.focus === 'string') state.focus = params.focus;
    if (typeof params.playing === 'boolean') state.playing = params.playing;
  };

  const update = (time) => {
    if (!state.playing) return;

    // Smooth undulating sinusoidal flagellar wave on ALL spermatozoa (Lumen + Meiosis Tree!)
    animatedSperm.forEach((sp) => {
      sp.tailSegs.forEach((piv, segIdx) => {
        piv.rotation.z = Math.sin(time * 14 - segIdx * 0.85 + sp.phaseOffset) * (0.20 + segIdx * 0.045);
      });
    });

    // Subtle metabolic pulse on interstitial Leydig cells (Testosterone release!) & Meiosis parent cells
    const pulse = 1.0 + Math.sin(time * 2.6) * 0.05;
    leydigMeshes.forEach((lc, i) => {
      const p = 1.0 + Math.sin(time * 2.4 + i) * 0.06;
      lc.scale.set(1.2 * p, 0.85 * p, 0.65 * p);
    });
    mSg.rotation.y = time * 0.55;
    mPs.rotation.y = -time * 0.45;
    mPs.scale.setScalar(pulse);
  };

  const getTelemetry = () => {
    const labels = {
      overview: '64–74 Day Cycle · 1×2n → 4 Haploid Sperm (n = 23)',
      testis: 'Testis (~250 Lobules) · Epididymis Maturation · 35°C Optimal',
      tubule: 'Sertoli (FSH · Blood-Testis Barrier) · Leydig (LH → Testosterone)',
      meiosis: 'Mitosis (2n) → Meiosis I (2×n) → Meiosis II (4×n) → Spermiogenesis',
    };
    return {
      focus: state.focus,
      statusLabel: labels[state.focus] || labels.overview,
      playing: state.playing,
    };
  };

  return {
    root,
    update,
    setParams,
    getCameraForFocus,
    getTelemetry,
    defaultCamera: { pos: [0.02, -0.08, 6.85], target: [0.0, -0.08, 0] },
  };
}
