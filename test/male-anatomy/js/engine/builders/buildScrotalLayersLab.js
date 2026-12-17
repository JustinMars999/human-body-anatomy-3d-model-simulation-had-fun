import * as THREE from 'three';
import { getClinicalTextures } from '../textures.js';
import { makeClinicalPin } from '../labels.js?v=12';
import { createAnatomicalGlansGeometry, createAnatomicalShaftGeometry } from '../anatomyGeometry.js?v=10';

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
 * TAB 3: BILATERAL 2-TESTICLE THIEME / IMAIOS / McGRAW-HILL 7-LAYER SCROTAL & INGUINAL DISSECTION LAB
 *  - Shows BOTH TESTICLES (Right & Left separated by Midline Scrotal Septum / Raphe!):
 *    * VIEWER'S RIGHT (Anatomical Left): OPEN FRONT-FACING (+Z) 7-LAYER STEPPED DISSECTION!
 *      1. Rugose Scrotal Skin → 2. Dartos Muscle → 3. External Spermatic Fascia →
 *      4. Striated Red Cremaster Muscle → 5. Internal Spermatic Fascia →
 *      6. Translucent Tunica Vaginalis (+ Hydrocele!) → 7. Pearly Tunica Albuginea, Testis,
 *      Epididymis (Caput/Corpus/Cauda), Pampiniform Venous Plexus (+ Varicocele!),
 *      Testicular Artery, Yellow Testicular Nerve & Muscular Vas Deferens!
 *    * VIEWER'S LEFT (Anatomical Right): Intact Paired Right Testis enclosed in Striated Cremaster Muscle
 *      & Translucent Scrotal Wall (matches McGraw-Hill bilateral cadaveric dissection plate!)
 *    * SUPERIOR: Bilateral Inguinal Ligaments + Superficial Inguinal Rings + Adjacent Penile Shaft
 *      with 4-Layer Fascial Cutaway Window (Skin → Dartos → Buck's → Dorsal NVB)!
 */
export function buildScrotalLayersLab({ onSelect }) {
  const root = new THREE.Group();
  root.name = 'ScrotalLayersLabRoot';
  const tex = getClinicalTextures();

  const state = {
    peelDepth: 1, // Default = 1 (ALL 7 concentric stepped layers clearly visible like Thieme Plate 2!)
    hydrocele: false,
    varicocele: false,
    torsion: false,
    orchitis: false,
  };

  /**
   * Creates a concentric shell whose surgical cutaway window opens 100% STRAIGHT TOWARD THE FRONT CAMERA (+Z)!
   * In Three.js SphereGeometry:
   *   x = -r cos(phi) sin(theta), z = r sin(phi) sin(theta)
   *   So +Z (Front) is at phi = +PI/2!
   *   Therefore starting the solid back shell at phiStart = PI/2 + openHalf with phiLength = 2*PI - 2*openHalf
   *   creates a crisp symmetrical anterior window facing straight toward +Z!
   */
  function makeFrontWindowShell(radius, sx, sy, sz, mat, openHalfRad) {
    const phiStart = Math.PI * 0.5 + openHalfRad;
    const phiLength = Math.PI * 2 - openHalfRad * 2;
    const geo = new THREE.SphereGeometry(radius, 40, 28, phiStart, phiLength, 0.14, Math.PI - 0.28);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  }

  /**
   * Builds ONE SINGLE UNIFIED BILOBED SCROTAL SAC enclosing BOTH Right & Left hemiscrota
   * (anatomically accurate: Skin & Dartos Fascia are SHARED single layers across the entire scrotum,
   * while Layers 3–7 are paired individually for each testis!), with a clean front-facing (+Z) surgical window!
   */
  function makeUnifiedBilobedScrotumShell({ halfWidth, halfHeight, depth, mat, openHalfRad }) {
    const phiStart = Math.PI * 0.5 + openHalfRad;
    const phiLength = Math.PI * 2 - openHalfRad * 2;
    const geo = new THREE.SphereGeometry(1, 56, 36, phiStart, phiLength, 0.26, Math.PI - 0.30);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const ux = pos.getX(i); // -1..+1 across BOTH hemiscrota
      const uy = pos.getY(i); // +1 top (pubic/perineal neck) -> -1 bottom pouch
      const uz = pos.getZ(i); // +1 front -> -1 back

      const absX = Math.abs(ux);
      // Natural bilobed inferior contour: subtle midline Scrotal Raphe crease + full bilateral pouches (zero corner clipping!)
      const midlineDip = Math.exp(-Math.pow(absX / 0.20, 2)) * (uy < 0.25 ? 0.14 : 0.04);
      const lobeFullness = Math.exp(-Math.pow((absX - 0.50) / 0.48, 2)) * (uy < 0.45 ? 0.18 : 0.04);
      const leftDrop = ux > 0 ? -0.075 * Math.min(1, absX * 1.8) * (uy < 0.20 ? 1 : 0.2) : 0;
      const neckTaper = uy > 0.25 ? 1.0 - (uy - 0.25) * 0.16 : 1.0 + Math.abs(Math.min(0, uy)) * 0.08;

      const x = ux * halfWidth * neckTaper;
      const y = uy * halfHeight + leftDrop + (uy < 0 ? midlineDip * 0.42 : 0);
      const z = uz * depth * (1.0 + lobeFullness - midlineDip * 0.75);
      pos.setXYZ(i, x, y, z);
    }

    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }

  /**
   * Same front-facing (+Z) window for CylinderGeometry spermatic cord coverings!
   * In Three.js CylinderGeometry: x = r sin(theta), z = r cos(theta) -> +Z is at theta = 0!
   */
  function makeFrontCordSleeve(rTop, rBot, height, mat, openHalfRad) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, height, 28, 1, true, openHalfRad, Math.PI * 2 - openHalfRad * 2);
    return new THREE.Mesh(geo, mat);
  }

  // Shared Anatomical Materials
  const skinMat = new THREE.MeshPhysicalMaterial({ color: 0xd89f82, map: tex.scrotum, bumpMap: tex.scrotumBump, bumpScale: 0.022, roughness: 0.58, side: THREE.DoubleSide });
  const dartosMat = new THREE.MeshPhysicalMaterial({ color: 0xcf6e5c, roughness: 0.52, side: THREE.DoubleSide });
  const extMat = new THREE.MeshPhysicalMaterial({ color: 0xe6dac0, roughness: 0.50, side: THREE.DoubleSide });
  const cremMat = new THREE.MeshPhysicalMaterial({ color: 0xb23636, map: tex.muscle, bumpMap: tex.muscleBump, bumpScale: 0.020, roughness: 0.48, side: THREE.DoubleSide });
  const intMat = new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, roughness: 0.38, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const tvMat = new THREE.MeshPhysicalMaterial({ color: 0x818cf8, roughness: 0.18, clearcoat: 0.45, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
  const testisMat = new THREE.MeshPhysicalMaterial({ color: 0xf4e3e7, map: tex.albuginea, roughness: 0.26, clearcoat: 0.34 });
  const epiMat = new THREE.MeshPhysicalMaterial({ color: 0xdca19a, bumpMap: tex.skinBump, bumpScale: 0.012, roughness: 0.38, clearcoat: 0.16 });
  const artMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.28, clearcoat: 0.26 });
  const veinMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.30, clearcoat: 0.26 });
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
  const vasMat = new THREE.MeshPhysicalMaterial({ color: 0xf1d2b0, roughness: 0.36 });
  const ingMat = new THREE.MeshPhysicalMaterial({ color: 0xe9e1ce, roughness: 0.50 });

  // =========================================================================
  // 0. ANATOMICAL INGUINAL-THIGH DISSECTION BED (McGraw-Hill Specimen Context!)
  // =========================================================================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, 0.05, -0.44);
  const fasciaBedMat = new THREE.MeshPhysicalMaterial({ color: 0xe2d3be, map: tex.skin, roughness: 0.68 });
  const thighMuscMat = new THREE.MeshPhysicalMaterial({ color: 0xc27b72, map: tex.muscle, roughness: 0.62 });

  // Smooth sculpted lower-abdominal aponeurosis contour framing both inguinal ligaments (zero sharp box edges!)
  const abdShape = new THREE.Shape();
  abdShape.moveTo(-1.62, 0.36);
  abdShape.quadraticCurveTo(0, 0.56, 1.62, 0.36);
  abdShape.quadraticCurveTo(1.74, 0.0, 1.48, -0.34);
  abdShape.quadraticCurveTo(0, -0.52, -1.48, -0.34);
  abdShape.quadraticCurveTo(-1.74, 0.0, -1.62, 0.36);
  const abdWall = new THREE.Mesh(
    new THREE.ExtrudeGeometry(abdShape, { depth: 0.10, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4 }),
    fasciaBedMat
  );
  abdWall.position.set(0, 1.24, -0.14);
  bedGroup.add(abdWall);

  // Bilateral upper medial thigh muscular contours (Sartorius / Adductor Longus / Gracilis bed!)
  [-1, 1].forEach((side) => {
    const thighOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 2.25, 24), fasciaBedMat);
    thighOuter.position.set(side * 1.44, 0.06, -0.04);
    thighOuter.rotation.z = side * -0.06;

    const adductor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 1.85, 20), thighMuscMat);
    adductor.position.set(side * 1.04, -0.14, -0.02);
    adductor.rotation.z = side * -0.12;
    bedGroup.add(thighOuter, adductor);
  });
  tagTree(bedGroup, 'Inguinal-Femoral Dissection Bed (External Oblique Aponeurosis & Medial Thigh Muscles)', 'pelvis');
  root.add(bedGroup);

  // =========================================================================
  // 1. RIGHT SIDE OF SCREEN (ANATOMICAL LEFT TESTIS — OPEN 7-LAYER DISSECTION!)
  // =========================================================================
  const leftSide = new THREE.Group();
  leftSide.position.set(0.54, -0.14, 0);
  root.add(leftSide);

  // Layer 7 (Core): Pearly Testis + Epididymis + Vas Deferens + Artery + Nerve + Pampiniform Plexus
  const layer7 = new THREE.Group();
  const leftTestisMat = testisMat.clone();
  const leftEpiMat = epiMat.clone();
  const leftGonadUnit = new THREE.Group();
  leftGonadUnit.position.set(0, -0.26, 0);

  const testisL = new THREE.Mesh(new THREE.SphereGeometry(0.36, 36, 26), leftTestisMat);
  testisL.scale.set(0.84, 1.18, 0.78);
  tagTree(testisL, 'Layer 7: Left Testis & Tunica Albuginea (Hangs Lower)', 'testis');

  const epiHeadL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 22, 16), leftEpiMat);
  epiHeadL.scale.set(1.22, 0.84, 0.88);
  epiHeadL.position.set(-0.04, 0.42, 0.12);
  const epiBodyL = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.04, 0.42, 0.12),
        new THREE.Vector3(0.22, 0.32, 0.08),
        new THREE.Vector3(0.29, 0.06, 0.02),
        new THREE.Vector3(0.22, -0.26, -0.04),
        new THREE.Vector3(0.06, -0.38, -0.05),
      ]),
      32,
      0.072,
      16,
      false
    ),
    leftEpiMat
  );
  tagTree(epiHeadL, 'Epididymis — Caput (Head)', 'epididymis');
  tagTree(epiBodyL, 'Epididymis — Corpus (Body) & Cauda (Tail)', 'epididymis');
  leftGonadUnit.add(testisL, epiHeadL, epiBodyL);

  // Acute Testicular Torsion 360° Spiral Twisted Cord Knot (visible when state.torsion = true!)
  const torsionKnotGroup = new THREE.Group();
  torsionKnotGroup.position.set(0, 0.28, 0.05);
  torsionKnotGroup.visible = false;
  const twistMatVein = new THREE.MeshPhysicalMaterial({ color: 0x312e81, roughness: 0.32, clearcoat: 0.25 });
  const twistMatArt = new THREE.MeshPhysicalMaterial({ color: 0x7f1d1d, roughness: 0.32, clearcoat: 0.25 });
  for (let strand = 0; strand < 2; strand++) {
    const tPts = [];
    for (let s = 0; s <= 24; s++) {
      const f = s / 24;
      const ang = f * Math.PI * 4 + strand * Math.PI;
      const rad = 0.085 * (1 - Math.abs(f - 0.5) * 0.45);
      tPts.push(new THREE.Vector3(Math.cos(ang) * rad, (f - 0.5) * 0.36, Math.sin(ang) * rad));
    }
    torsionKnotGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 36, 0.030, 10, false), strand === 0 ? twistMatVein : twistMatArt)
    );
  }
  const twistRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.022, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0x7f1d1d, emissiveIntensity: 0.35, roughness: 0.38 })
  );
  twistRing.rotation.x = Math.PI / 2;
  torsionKnotGroup.add(twistRing);
  tagTree(torsionKnotGroup, 'Acute Testicular Torsion — 360° Twisted Spermatic Cord (Surgical Salvage Window <6 Hours!)', 'spermatic_cord');

  const vasL = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06, -0.64, -0.05),
        new THREE.Vector3(0.18, -0.05, -0.08),
        new THREE.Vector3(0.14, 0.62, -0.04),
        new THREE.Vector3(0.10, 1.24, -0.04),
      ]),
      32,
      0.032,
      12,
      false
    ),
    vasMat
  );
  tagTree(vasL, 'Ductus (Vas) Deferens', 'spermatic_cord');

  const artL = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, 1.26, 0.02),
        new THREE.Vector3(-0.01, 0.72, 0.06),
        new THREE.Vector3(0.0, 0.22, 0.08),
      ]),
      24,
      0.028,
      12,
      false
    ),
    artMat
  );
  tagTree(artL, 'Testicular Artery (from Abdominal Aorta)', 'spermatic_cord');

  const nerveL = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.09, 1.26, 0.05),
        new THREE.Vector3(-0.10, 0.72, 0.08),
        new THREE.Vector3(-0.06, 0.22, 0.10),
      ]),
      22,
      0.018,
      10,
      false
    ),
    nerveMat
  );
  tagTree(nerveL, 'Testicular Nerve & Genital Branch of Genitofemoral (L1–L2)', 'spermatic_cord');

  const pampGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const pts = [];
    const xBase = -0.12 + i * 0.085;
    for (let s = 0; s <= 16; s++) {
      const t = s / 16;
      const y = 0.18 + t * 1.06;
      pts.push(new THREE.Vector3(xBase + Math.sin(t * Math.PI * 5 + i * 1.4) * 0.036, y, 0.07 + Math.cos(t * Math.PI * 4 + i) * 0.036));
    }
    pampGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.022, 10, false), veinMat));
  }
  tagTree(pampGroup, 'Pampiniform Venous Plexus (Varicocele Site)', 'spermatic_cord');

  layer7.add(leftGonadUnit, torsionKnotGroup, vasL, artL, nerveL, pampGroup);
  leftSide.add(layer7);

  // Layer 6: Tunica Vaginalis (Front-opening stepped window!) + Hydrocele fluid
  const layer6 = new THREE.Group();
  const tvShell = makeFrontWindowShell(0.42, 0.94, 1.22, 0.88, tvMat, 0.98);
  tvShell.position.set(0.02, -0.24, 0);
  tagTree(tvShell, 'Layer 6: Tunica Vaginalis (Serous Peritoneal Sac)', 'testis');

  const hydroceleFluid = new THREE.Mesh(
    new THREE.SphereGeometry(0.43, 28, 22),
    new THREE.MeshPhysicalMaterial({ color: 0xfef08a, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.14, clearcoat: 0.65, transparent: true, opacity: 0.44, depthWrite: false })
  );
  hydroceleFluid.scale.set(0.98, 1.24, 0.94);
  hydroceleFluid.position.set(0.02, -0.24, 0.05);
  hydroceleFluid.visible = false;
  tagTree(hydroceleFluid, 'Hydrocele (Serous Fluid — Transilluminates!)', 'testis');
  layer6.add(tvShell, hydroceleFluid);
  leftSide.add(layer6);

  // Layer 5: Internal Spermatic Fascia (stepped slightly wider window!)
  const layer5 = new THREE.Group();
  const intShell = makeFrontWindowShell(0.48, 0.95, 1.25, 0.91, intMat, 0.88);
  intShell.position.set(0.02, -0.22, 0);
  const intCord = makeFrontCordSleeve(0.20, 0.28, 0.72, intMat, 0.92);
  intCord.position.set(0.02, 0.62, 0);
  tagTree(layer5, 'Layer 5: Internal Spermatic Fascia (Transversalis Fascia)', 'spermatic_cord');
  layer5.add(intShell, intCord);
  leftSide.add(layer5);

  // Layer 4: Striated Red Cremaster Muscle & Fascia (clearly stepped outside Layer 5!)
  const layer4 = new THREE.Group();
  const cremShell = makeFrontWindowShell(0.54, 0.96, 1.28, 0.94, cremMat, 0.78);
  cremShell.position.set(0.02, -0.20, 0);
  const cremCord = makeFrontCordSleeve(0.24, 0.34, 0.78, cremMat, 0.80);
  cremCord.position.set(0.02, 0.66, 0);
  tagTree(layer4, 'Layer 4: Cremaster Muscle & Fascia (Internal Oblique · L1–L2 Reflex)', 'spermatic_cord');
  layer4.add(cremShell, cremCord);
  leftSide.add(layer4);

  // Layer 3: External Spermatic Fascia
  const layer3 = new THREE.Group();
  const extShell = makeFrontWindowShell(0.60, 0.97, 1.30, 0.96, extMat, 0.68);
  extShell.position.set(0.02, -0.18, 0);
  const extCord = makeFrontCordSleeve(0.28, 0.39, 0.82, extMat, 0.68);
  extCord.position.set(0.02, 0.68, 0);
  tagTree(layer3, 'Layer 3: External Spermatic Fascia (External Oblique)', 'spermatic_cord');
  layer3.add(extShell, extCord);
  leftSide.add(layer3);

  // =========================================================================
  // 2. ONE SINGLE UNIFIED BILOBED SCROTAL SAC (SHARED LAYERS 1 & 2: SKIN + DARTOS & SEPTUM!)
  // =========================================================================
  // Layer 2 (SHARED): Unified Dartos Muscle & Superficial Fascia lining BOTH compartments + internal Midline Scrotal Septum!
  const layer2 = new THREE.Group();
  const unifiedDartos = makeUnifiedBilobedScrotumShell({
    halfWidth: 1.34,
    halfHeight: 1.06,
    depth: 0.84,
    mat: dartosMat,
    openHalfRad: 0.86,
  });
  unifiedDartos.position.set(-0.04, -0.32, -0.03);
  const septum = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 1.18, 0.58),
    new THREE.MeshPhysicalMaterial({ color: 0xc27a66, roughness: 0.58 })
  );
  septum.position.set(-0.04, -0.36, -0.02);
  tagTree(unifiedDartos, 'Layer 2: Unified Dartos Muscle & Superficial Fascia (Shared Single Scrotal Lining)', 'testis');
  tagTree(septum, 'Midline Scrotal Septum (Dartos Infolding Dividing Single Scrotum into Right & Left Compartments)', 'testis');
  layer2.add(unifiedDartos, septum);
  root.add(layer2);

  // Layer 1 (SHARED): ONE SINGLE Unified Rugose Scrotal Skin Sac enclosing BOTH Right & Left Testes!
  const layer1 = new THREE.Group();
  const unifiedSkin = makeUnifiedBilobedScrotumShell({
    halfWidth: 1.42,
    halfHeight: 1.13,
    depth: 0.91,
    mat: skinMat,
    openHalfRad: 0.74,
  });
  unifiedSkin.position.set(-0.04, -0.32, -0.03);
  tagTree(unifiedSkin, 'Layer 1: Unified Rugose Scrotal Skin (Single Continuous Bilobed Pouch)', 'testis');
  layer1.add(unifiedSkin);
  root.add(layer1);

  const concentricLayers = [layer1, layer2, layer3, layer4, layer5, layer6, layer7];

  // =========================================================================
  // 3. LEFT SIDE OF SCREEN (PAIRED ANATOMICAL RIGHT TESTIS — INTACT CREMASTERIC VIEW INSIDE SHARED SCROTUM!)
  // =========================================================================
  const rightSide = new THREE.Group();
  rightSide.position.set(-0.62, -0.08, -0.02); // Anatomical Right testis sits slightly higher!
  root.add(rightSide);

  // Paired Right Testis + Intact Cremasteric Sheath (NO duplicate scrotal skin sack — enclosed inside the SINGLE unified scrotum!)
  const testisR = new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 24), testisMat);
  testisR.scale.set(0.84, 1.16, 0.78);
  testisR.position.set(0, -0.26, 0);
  tagTree(testisR, 'Right Testis (Paired Gonad — Sits Slightly Higher)', 'testis');

  const cremIntactR = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xb23636, map: tex.muscle, bumpMap: tex.muscleBump, bumpScale: 0.018, roughness: 0.48, transparent: true, opacity: 0.78 })
  );
  cremIntactR.scale.set(0.92, 1.24, 0.88);
  cremIntactR.position.set(0, -0.24, 0);
  tagTree(cremIntactR, 'Right Cremaster Muscle Within Cremasteric Fascia', 'spermatic_cord');

  const cordIntactR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 1.12, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xb23636, map: tex.muscle, roughness: 0.48, transparent: true, opacity: 0.84 })
  );
  cordIntactR.position.set(-0.04, 0.60, 0);
  tagTree(cordIntactR, 'Right Spermatic Cord (Covered by Cremasteric Fascia)', 'spermatic_cord');

  rightSide.add(testisR, cremIntactR, cordIntactR);

  // =========================================================================
  // 4. BILATERAL INGUINAL LIGAMENTS + SUPERFICIAL INGUINAL RINGS
  // =========================================================================

  // Bilateral Inguinal Ligaments forming classic V-arch + Superficial Inguinal Rings!
  [-1, 1].forEach((side) => {
    const lig = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.42, 1.48, -0.06),
          new THREE.Vector3(side * 0.66, 1.18, 0.04),
          new THREE.Vector3(side * 0.04, 0.94, 0.04),
        ]),
        20,
        0.048,
        12,
        false
      ),
      ingMat
    );
    tagTree(lig, 'Inguinal Ligament (ASIS → Pubic Tubercle)', 'spermatic_cord');

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.030, 12, 32), ingMat);
    ring.rotation.x = Math.PI / 2 + 0.25;
    ring.position.set(side > 0 ? 0.58 : -0.66, 1.06, 0.02);
    tagTree(ring, 'Superficial Inguinal Ring (Spermatic Cord Exit)', 'spermatic_cord');
    root.add(lig, ring);
  });

  // =========================================================================
  // 4. CENTER-SUPERIOR PENILE SHAFT WITH 4-LAYER FASCIAL WINDOW (PLATE 3!)
  // =========================================================================
  const penileCenter = new THREE.Group();
  penileCenter.position.set(-0.04, 0.56, 0.42);
  penileCenter.rotation.x = -1.18; // Angled slightly upward-anteriorly so BOTH testicles below are 100% unobstructed!
  root.add(penileCenter);

  const pShaft = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.21, botRadius: 0.19, yTop: 0.42, yBot: -0.34, capTop: true }),
    new THREE.MeshPhysicalMaterial({ color: 0xe0ae92, map: tex.skin, bumpMap: tex.skinBump, bumpScale: 0.012, roughness: 0.54, sheen: 0.34, sheenColor: new THREE.Color(0xffc7b5) })
  );
  tagTree(pShaft, 'Penile Shaft Skin', 'dorsal_nvb');

  const pGlans = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.19, coronaRadius: 0.235, length: 0.48 }),
    new THREE.MeshPhysicalMaterial({ color: 0xd68592, map: tex.glans, bumpMap: tex.skinBump, bumpScale: 0.004, roughness: 0.30, clearcoat: 0.30, sheen: 0.34, sheenColor: new THREE.Color(0xffb5c2) })
  );
  pGlans.position.set(0, -0.34, 0);
  tagTree(pGlans, 'Glans Penis & Oblique Corona', 'glans');

  // 4-Layer Stepped Fascial Window on dorsal surface (+Z)
  const corpW = new THREE.Mesh(
    new THREE.CylinderGeometry(0.198, 0.198, 0.44, 24, 1, true, -0.45, 0.90),
    new THREE.MeshPhysicalMaterial({ color: 0xa93c54, map: tex.cavernosa, roughness: 0.38, side: THREE.DoubleSide })
  );
  corpW.position.y = 0.02;
  const bucksW = new THREE.Mesh(
    new THREE.CylinderGeometry(0.207, 0.207, 0.32, 24, 1, true, -0.38, 0.76),
    new THREE.MeshPhysicalMaterial({ color: 0xbfe4f7, roughness: 0.32, transparent: true, opacity: 0.76, side: THREE.DoubleSide })
  );
  bucksW.position.y = 0.08;
  const dartosW = new THREE.Mesh(
    new THREE.CylinderGeometry(0.216, 0.216, 0.20, 24, 1, true, -0.32, 0.64),
    new THREE.MeshPhysicalMaterial({ color: 0xd98570, roughness: 0.5, transparent: true, opacity: 0.80, side: THREE.DoubleSide })
  );
  dartosW.position.y = 0.14;

  const wVein = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.44, 10), veinMat);
  wVein.position.set(0, 0.02, 0.204);
  const wArt = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.44, 10), artMat);
  wArt.position.set(0.036, 0.02, 0.200);
  const wNrv = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.44, 10), nerveMat);
  wNrv.position.set(-0.036, 0.02, 0.200);
  tagTree(bucksW, 'Deep Penile Fascia (Buck’s Fascia)', 'dorsal_nvb');
  tagTree(wVein, 'Dorsal Neurovascular Bundle', 'dorsal_nvb');

  penileCenter.add(pShaft, pGlans, corpW, bucksW, dartosW, wVein, wArt, wNrv);

  // =========================================================================
  // 5. CLEAN NON-OVERLAPPING MARGIN LABELS WITH LEADER DOTS
  // =========================================================================
  const addPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    root.add(p);
    return p;
  };

  // Left Margin Labels (tucked cleanly inside 978px viewport & below top-left controls pill!)
  addPin('Inguinal Ligament & Ring', [-1.22, 1.18, 0.14], [-0.72, 1.14, 0.04], '#d97706', 'spermatic_cord');
  addPin('Penile Fascia (Dartos · Buck’s)', [-1.28, 0.68, 0.34], [-0.04, 0.54, 0.60], '#0369a1', 'dorsal_nvb');
  addPin('Right Cord & Cremaster', [-1.32, 0.16, 0.18], [-0.66, 0.32, 0.18], '#b83b3b', 'spermatic_cord');
  addPin('Right Testis (Intact)', [-1.30, -0.44, 0.22], [-0.62, -0.34, 0.26], '#0f766e', 'testis');
  const pinSeptum = addPin('Midline Scrotal Septum', [-0.46, -1.20, 0.24], [-0.05, -0.78, 0.16], '#b45309', 'testis');

  // Right Margin Labels (pointing to each stepped layer of Dissected Left Scrotum!)
  addPin('Nerve, Artery & Pampiniform', [1.26, 1.12, 0.22], [0.54, 0.72, 0.14], '#2563eb', 'spermatic_cord');
  addPin('3–4. Ext. & Cremaster', [1.32, 0.56, 0.26], [0.78, 0.42, 0.22], '#b83b3b', 'spermatic_cord');
  addPin('Epididymis (Caput/Corpus)', [1.34, 0.14, 0.28], [0.76, -0.10, 0.18], '#be123c', 'epididymis');
  addPin('5–6. Int. & Tunica Vaginalis', [1.34, -0.28, 0.30], [0.92, -0.34, 0.24], '#6366f1', 'testis');
  const pinSkinDartos = addPin('1–2. Unified Skin & Dartos', [1.34, -0.74, 0.34], [1.14, -0.58, 0.30], '#c96f5b', 'testis');
  addPin('7. Left Testis & Albuginea', [0.76, -1.20, 0.36], [0.54, -0.44, 0.28], '#e11d48', 'testis');

  function syncLayers() {
    concentricLayers.forEach((grp, idx) => {
      const layerNum = idx + 1;
      if (layerNum === 7) {
        grp.visible = true;
        return;
      }
      grp.visible = layerNum >= state.peelDepth;
    });

    // Auto-hide Unified Skin/Dartos & Septum pins once Layers 1–2 are peeled away (zero orphaned labels!)
    pinSkinDartos.userData.forceHidden = state.peelDepth >= 3;
    pinSeptum.userData.forceHidden = state.peelDepth >= 3;

    hydroceleFluid.visible = state.hydrocele;
    if (state.hydrocele) layer6.visible = true;

    const vScale = state.varicocele ? 1.75 : 1.0;
    pampGroup.scale.set(vScale, 1, vScale);

    // Acute Testicular Torsion vs. Epididymo-orchitis visual clinical states!
    torsionKnotGroup.visible = state.torsion;
    if (state.torsion) {
      // High-riding transverse "bell-clapper" lie + dusky ischemic cyanosis!
      leftGonadUnit.position.set(0.02, -0.10, 0.06);
      leftGonadUnit.rotation.set(0.18, 0.22, 0.68);
      leftGonadUnit.scale.set(1.06, 1.06, 1.06);
      leftTestisMat.color.setHex(0x88546d);
      leftEpiMat.color.setHex(0x7c3f58);
    } else if (state.orchitis) {
      // Inflammatory hyperemic swelling of Epididymis & Testis (normal vertical lie!)
      leftGonadUnit.position.set(0, -0.26, 0.02);
      leftGonadUnit.rotation.set(0, 0, 0);
      leftGonadUnit.scale.set(1.18, 1.15, 1.18);
      leftTestisMat.color.setHex(0xe399a3);
      leftEpiMat.color.setHex(0xc94252);
    } else {
      leftGonadUnit.position.set(0, -0.26, 0);
      leftGonadUnit.rotation.set(0, 0, 0);
      leftGonadUnit.scale.set(1, 1, 1);
      leftTestisMat.color.setHex(0xf4e3e7);
      leftEpiMat.color.setHex(0xdca19a);
    }
  }

  syncLayers();

  return {
    root,
    state,
    defaultCamera: { pos: [0.0, 0.06, 5.25], target: [0.0, 0.02, 0] },
    presets: {
      anterior: { pos: [0.0, 0.06, 5.25], target: [0.0, 0.02, 0] },
      scrotal_close: { pos: [0.58, -0.14, 2.45], target: [0.54, -0.16, 0] },
      penile_window: { pos: [-0.04, 1.35, 2.25], target: [-0.04, 0.56, 0.42] },
      posterior: { pos: [0.0, 0.12, -4.45], target: [0.0, 0.04, 0] },
    },
    setPeelDepth(depth) {
      state.peelDepth = THREE.MathUtils.clamp(Math.round(depth), 1, 7);
      syncLayers();
    },
    setHydrocele(val) {
      state.hydrocele = Boolean(val);
      syncLayers();
    },
    setVaricocele(val) {
      state.varicocele = Boolean(val);
      syncLayers();
    },
    setTorsion(val) {
      state.torsion = Boolean(val);
      if (state.torsion) { state.orchitis = false; state.hydrocele = false; }
      syncLayers();
    },
    setOrchitis(val) {
      state.orchitis = Boolean(val);
      if (state.orchitis) { state.torsion = false; }
      syncLayers();
    },
    update(dt, elapsed) {
      if (state.varicocele) {
        const pulse = 1.75 + Math.sin(elapsed * 3.5) * 0.07;
        pampGroup.scale.set(pulse, 1, pulse);
      }
      if (state.torsion) {
        torsionKnotGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.14;
      }
    },
  };
}
