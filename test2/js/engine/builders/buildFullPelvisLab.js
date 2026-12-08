import * as THREE from 'three';
import { NIH_MALE_MODELS } from '../../data/clinicalData.js?v=12';
import { loadNihOrganAligned } from '../nihLoader.js';
import { getClinicalTextures } from '../textures.js';
import { makeClinicalPin } from '../labels.js?v=12';
import {
  createAnatomicalGlansGeometry,
  createAnatomicalShaftGeometry,
  createAnatomicalPrepuceGeometry,
  createAnatomicalScrotumGeometry,
} from '../anatomyGeometry.js?v=3';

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

const NIH_PELVIC_VASC_URL =
  'https://cdn.humanatlas.io/digital-objects/ref-organ/blood-vasculature-male/v1.3/assets/3d-vh-m-blood-vasculature.glb';

/**
 * TAB 1: FULL 3D MALE REPRODUCTIVE & PELVIC ANATOMY ATLAS (COAXIAL DOCTOR-GRADE)
 * Every penile structure (Corpora Cavernosa, Corpus Spongiosum, Spongy Urethra,
 * Dorsal Neurovascular Bundle, Glans, Meatus, Frenulum, Shaft Skin & Prepuce) shares
 * ONE exact anatomical axis so nothing ever pokes out or misaligns!
 */
export function buildFullPelvisLab({ onSelect, onLoadStatus }) {
  const root = new THREE.Group();
  root.name = 'FullPelvisLabRoot';
  const tex = getClinicalTextures();

  const state = {
    circumcised: false,
    retraction: 0.0,
    explode: 0.0,
    sliceSagittal: false,
    sliceSagVal: 0.0,
    sliceAxial: false,
    sliceAxialVal: 0.2,
    layerModes: {
      pelvis: 'ghost',
      viscera: 'on',
      skin: 'ghost',
      erectile: 'on',
      gonads: 'on',
      vascular: 'on',
      muscles: 'on',
      bodyContour: 'off',
    },
  };

  const sagPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0);
  const axialPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.2);
  const pelvicTopClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.38);
  const bodyBottomClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.48);

  const layers = {
    pelvis: new THREE.Group(),
    viscera: new THREE.Group(),
    skin: new THREE.Group(),
    erectile: new THREE.Group(),
    gonads: new THREE.Group(),
    vascular: new THREE.Group(),
    muscles: new THREE.Group(),
    bodyContour: new THREE.Group(),
  };

  const explodeDirs = {
    pelvis: new THREE.Vector3(0, 0.08, -0.34),
    viscera: new THREE.Vector3(0.28, 0.24, 0),
    skin: new THREE.Vector3(-0.34, -0.18, 0.25),
    erectile: new THREE.Vector3(-0.32, -0.05, 0),
    gonads: new THREE.Vector3(0.05, -0.36, 0.22),
    vascular: new THREE.Vector3(0, 0.22, 0.34),
    muscles: new THREE.Vector3(0.22, -0.22, -0.15),
    bodyContour: new THREE.Vector3(-0.12, 0, -0.35),
  };

  Object.entries(layers).forEach(([k, g]) => {
    g.name = `layer_${k}`;
    root.add(g);
  });

  // Helper: creates an identical coaxial penile frame inside ANY layer so Explode works
  // while keeping Shaft Skin, Corpora, Spongiosum, Glans, Urethra & Dorsal NVB 100% aligned!
  // Outer tilts -Y smoothly toward Anterior (-X); Inner rotates +Z (Dorsal) -> -X (Anterior)!
  function makePenisCoaxialFrame(parentLayer) {
    const outer = new THREE.Group();
    outer.position.set(-0.54, -0.18, 0);
    outer.rotation.z = -0.32;
    const inner = new THREE.Group();
    inner.rotation.y = -Math.PI / 2;
    outer.add(inner);
    parentLayer.add(outer);
    return { outer, inner };
  }

  // Exact world-coordinate helper for seamlessly connecting pelvic roots to local penis frame
  const refFrame = makePenisCoaxialFrame(new THREE.Group());
  refFrame.outer.updateMatrixWorld(true);
  function penisLocalToWorld(x, y, z) {
    return new THREE.Vector3(x, y, z).applyMatrix4(refFrame.inner.matrixWorld);
  }

  // =========================================================================
  // 1. REAL NIH VISIBLE HUMAN CT PELVIS, BLADDER, PROSTATE & ILIAC VASCULATURE
  // =========================================================================
  const MALE_SCALE = 11.4;
  const MALE_ORIGIN = new THREE.Vector3(-0.005, 0.022, -0.012);

  function makeCcfHolder() {
    const h = new THREE.Group();
    h.scale.setScalar(MALE_SCALE);
    h.rotation.y = -Math.PI / 2;
    h.position.set(0.08, 0.24, 0);
    return h;
  }

  const pelvisCcf = makeCcfHolder();
  const visceraCcf = makeCcfHolder();
  const vascCcf = makeCcfHolder();
  const bodyCcf = makeCcfHolder();
  layers.pelvis.add(pelvisCcf);
  layers.viscera.add(visceraCcf);
  layers.vascular.add(vascCcf);
  layers.bodyContour.add(bodyCcf);

  const fallbackPelvis = new THREE.Group();
  const fallbackMat = new THREE.MeshPhysicalMaterial({ color: 0xebe1c9, map: tex.bone, roughness: 0.48, transparent: true, opacity: 0.28, depthWrite: false });
  const fPubis = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.30, 8, 14), fallbackMat);
  fPubis.position.set(-0.36, 0.36, 0);
  fPubis.rotation.z = 0.45;
  fallbackPelvis.add(fPubis);
  layers.pelvis.add(fallbackPelvis);

  const fallbackViscera = new THREE.Group();
  const fBlad = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), new THREE.MeshPhysicalMaterial({ color: 0xe28d76, roughness: 0.36 }));
  fBlad.scale.set(1.14, 0.88, 0.86);
  fBlad.position.set(0.10, 0.48, 0);
  const fProst = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xd97380, roughness: 0.34 }));
  fProst.position.set(0.14, 0.12, 0);
  fallbackViscera.add(fBlad, fProst);
  layers.viscera.add(fallbackViscera);

  let nihLoadedCount = 0;
  let streamStarted = false;

  function ensureNihLoaded() {
    if (streamStarted) return;
    streamStarted = true;
    onLoadStatus?.('Streaming NIH Visible Human 3D CT Pelvis, Bladder, Prostate & Iliac Vessels...', true);

    const markLoaded = () => {
      nihLoadedCount++;
      applyLayerModes();
      applyClippingPlanes();
      if (nihLoadedCount >= 4) {
        onLoadStatus?.('NIH Visible Human 3D CT Models Ready (4/4)', false);
      }
    };

    loadNihOrganAligned({
      ...NIH_MALE_MODELS.pelvis,
      structKey: 'pelvis',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xebe1c9,
          map: tex.bone,
          roughness: 0.46,
          metalness: 0.02,
          side: THREE.DoubleSide,
        }),
    })
      .then((m) => {
        m.position.sub(MALE_ORIGIN);
        pelvisCcf.add(m);
        fallbackPelvis.visible = false;
        markLoaded();
      })
      .catch(() => markLoaded());

    loadNihOrganAligned({
      ...NIH_MALE_MODELS.bladder,
      structKey: 'bladder',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xe48d75,
          roughness: 0.34,
          clearcoat: 0.18,
          side: THREE.DoubleSide,
        }),
    })
      .then((m) => {
        m.position.sub(MALE_ORIGIN);
        visceraCcf.add(m);
        fallbackViscera.visible = false;
        markLoaded();
      })
      .catch(() => markLoaded());

    loadNihOrganAligned({
      ...NIH_MALE_MODELS.prostate,
      structKey: 'prostate',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0xd96f7e,
          roughness: 0.34,
          clearcoat: 0.2,
          side: THREE.DoubleSide,
        }),
    })
      .then((m) => {
        m.position.sub(MALE_ORIGIN);
        visceraCcf.add(m);
        markLoaded();
      })
      .catch(() => markLoaded());

    loadNihOrganAligned({
      url: NIH_PELVIC_VASC_URL,
      tr: [-111.89, -43.05, -90.52],
      dim: [236.2, 871.8, 187.4],
      name: 'Pelvic Iliac Vasculature — Internal/External Iliac Vessels (NIH CT)',
      structKey: 'spermatic_cord',
      materialFn: (meshName) => {
        const isVein = /vein|vena|iliac_v|cava/i.test(meshName || '');
        const m = new THREE.MeshPhysicalMaterial({
          color: isVein ? 0x2563eb : 0xc8262e,
          roughness: 0.34,
          clearcoat: 0.22,
          side: THREE.DoubleSide,
        });
        m.userData.needsPelvicTopClip = true;
        return m;
      },
    })
      .then((m) => {
        m.position.sub(MALE_ORIGIN);
        vascCcf.add(m);
        markLoaded();
      })
      .catch(() => markLoaded());

    // Optional Real NIH Visible Human Male Pelvic/Thigh Surface Contour (clipped cleanly to pelvic specimen!)
    loadNihOrganAligned({
      ...NIH_MALE_MODELS.skin,
      structKey: 'pelvis',
      materialFn: () => {
        const m = new THREE.MeshPhysicalMaterial({
          color: 0xd9b39c,
          roughness: 0.62,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        m.userData.needsBodyClip = true;
        return m;
      },
    })
      .then((m) => {
        m.position.sub(MALE_ORIGIN);
        bodyCcf.add(m);
        applyLayerModes();
        applyClippingPlanes();
      })
      .catch(() => {});
  }

  // =========================================================================
  // 2. VISCERA: SEMINAL VESICLES, COWPER'S GLANDS & POSTERIOR RECTUM (DRE)
  // =========================================================================
  const semVesMat = new THREE.MeshPhysicalMaterial({ color: 0xe58a9c, bumpMap: tex.skinBump, bumpScale: 0.015, roughness: 0.4, clearcoat: 0.14 });
  [-1, 1].forEach((side) => {
    const sv = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.24, 0.18, side * 0.06),
          new THREE.Vector3(0.36, 0.32, side * 0.16),
          new THREE.Vector3(0.42, 0.46, side * 0.24),
        ]),
        18,
        0.052,
        14,
        false
      ),
      semVesMat
    );
    tagTree(sv, 'Seminal Vesicle (60–70% Fructose-Rich Ejaculate)', 'seminal_vesicles');
    layers.viscera.add(sv);

    const cowper = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.35 }));
    cowper.position.set(0.11, -0.05, side * 0.055);
    tagTree(cowper, 'Bulbourethral (Cowper’s) Gland', 'bulbourethral');
    layers.viscera.add(cowper);
  });

  const rectumMat = new THREE.MeshPhysicalMaterial({ color: 0xd4967b, bumpMap: tex.skinBump, bumpScale: 0.01, roughness: 0.52, transparent: true, opacity: 0.55 });
  const rectum = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.72, 0.78, 0),
        new THREE.Vector3(0.64, 0.24, 0),
        new THREE.Vector3(0.56, -0.38, 0),
      ]),
      24,
      0.17,
      18,
      false
    ),
    rectumMat
  );
  tagTree(rectum, 'Rectum (Posterior Landmark for Prostate DRE)', 'rectum');
  layers.viscera.add(rectum);

  // =========================================================================
  // 3. COAXIAL ERECTILE BODIES: CORPORA CAVERNOSA, CRURA, SPONGIOSUM & GLANS
  // =========================================================================
  const cavMat = new THREE.MeshPhysicalMaterial({ color: 0x9b3149, map: tex.cavernosa, bumpMap: tex.muscleBump, bumpScale: 0.012, roughness: 0.36, clearcoat: 0.22 });
  const spongMat = new THREE.MeshPhysicalMaterial({ color: 0xd07182, bumpMap: tex.skinBump, bumpScale: 0.008, roughness: 0.34, clearcoat: 0.24 });
  const glansMoistMat = new THREE.MeshPhysicalMaterial({ color: 0xd97d8a, map: tex.glans, bumpMap: tex.skinBump, bumpScale: 0.004, roughness: 0.24, clearcoat: 0.45, clearcoatRoughness: 0.2 });
  const glansDryMat = new THREE.MeshPhysicalMaterial({ color: 0xcf8c8f, map: tex.glans, bumpMap: tex.skinBump, bumpScale: 0.007, roughness: 0.54, clearcoat: 0.06 });
  const urethraMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.26, clearcoat: 0.28 });

  const erectilePenis = makePenisCoaxialFrame(layers.erectile);

  // Paired Corpora Cavernosa seamlessly running from Ischiopubic Rami (Crura) -> right inside the Glans dome!
  [-1, 1].forEach((side) => {
    // In penis local coords: x = side * 0.065 (Left/Right), z = +0.036 (Dorsal), y = +0.34 (root) -> -0.46 (inside glans!)
    const pRoot = penisLocalToWorld(side * 0.072, 0.34, 0.036);
    const pMid = penisLocalToWorld(side * 0.062, -0.04, 0.034);
    const pEnd = penisLocalToWorld(side * 0.044, -0.46, 0.022); // Terminates cleanly INSIDE the glans cap!
    const ccCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, -0.16, side * 0.42), // Crus anchored to ischiopubic ramus
      new THREE.Vector3(0.04, -0.05, side * 0.22),
      new THREE.Vector3(-0.22, 0.08, side * 0.11),
      pRoot,
      pMid,
      pEnd,
    ]);
    const ccMesh = new THREE.Mesh(new THREE.TubeGeometry(ccCurve, 44, 0.060, 18, false), cavMat);
    tagTree(ccMesh, side > 0 ? 'Left Corpus Cavernosum & Crus of Penis' : 'Right Corpus Cavernosum & Crus of Penis', 'corpora_cavernosa');
    layers.erectile.add(ccMesh);
  });

  // Bulb of Penis + Corpus Spongiosum running ventrally right into the Glans Penis!
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 18), spongMat);
  bulbMesh.scale.set(1.36, 0.84, 0.92);
  bulbMesh.position.set(0.06, -0.12, 0);
  tagTree(bulbMesh, 'Bulb of Penis (Attached Root of Corpus Spongiosum)', 'corpus_spongiosum');
  layers.erectile.add(bulbMesh);

  const spongCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, -0.11, 0),
    new THREE.Vector3(-0.20, -0.04, 0),
    penisLocalToWorld(0, 0.30, -0.062),
    penisLocalToWorld(0, -0.05, -0.056),
    penisLocalToWorld(0, -0.44, -0.030), // Merges seamlessly into Glans!
  ]);
  const spongTube = new THREE.Mesh(new THREE.TubeGeometry(spongCurve, 34, 0.058, 16, false), spongMat);
  tagTree(spongTube, 'Corpus Spongiosum (Ventral Erectile Cylinder)', 'corpus_spongiosum');
  layers.erectile.add(spongTube);

  // Anatomically Sculpted Oblique-Corona Glans Penis (exact cap over Corpora & Spongiosum!)
  const glansMesh = new THREE.Mesh(
    createAnatomicalGlansGeometry({ baseRadius: 0.162, coronaRadius: 0.198, length: 0.48 }),
    glansMoistMat
  );
  glansMesh.position.set(0, -0.36, 0);
  tagTree(glansMesh, 'Glans Penis, Oblique Corona & Coronal Sulcus', 'glans');
  erectilePenis.inner.add(glansMesh);

  const meatusSlit = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.009, 0.044, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b1d2b, roughness: 0.4 })
  );
  meatusSlit.position.set(0, -0.835, -0.016);
  meatusSlit.rotation.x = Math.PI / 2;
  tagTree(meatusSlit, 'External Urethral Meatus (Vertical Slit Opening)', 'glans');
  erectilePenis.inner.add(meatusSlit);

  const frenulumMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.22, 0.044),
    new THREE.MeshPhysicalMaterial({ color: 0xde8e98, roughness: 0.34, clearcoat: 0.22 })
  );
  frenulumMesh.position.set(0, -0.50, -0.152);
  frenulumMesh.rotation.x = 0.22;
  tagTree(frenulumMesh, 'Frenulum of Prepuce (Ventral Elastic Tether)', 'prepuce');
  erectilePenis.inner.add(frenulumMesh);

  // Complete 4-Segment Male Urethra ending EXACTLY inside the External Urethral Meatus!
  const urethraTube = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.11, 0.34, 0),
        new THREE.Vector3(0.12, 0.12, 0),
        new THREE.Vector3(0.05, -0.09, 0),
        new THREE.Vector3(-0.20, -0.04, 0),
        penisLocalToWorld(0, 0.30, -0.058),
        penisLocalToWorld(0, -0.08, -0.050),
        penisLocalToWorld(0, -0.46, -0.030),
        penisLocalToWorld(0, -0.82, -0.016), // Terminates precisely at External Urethral Meatus!
      ]),
      46,
      0.020,
      12,
      false
    ),
    urethraMat
  );
  tagTree(urethraTube, 'Male Urethra (Prostatic → Membranous → Bulbar → Spongy)', 'urethra');
  layers.erectile.add(urethraTube);

  // =========================================================================
  // 4. COAXIAL EXTERNAL SKIN, DYNAMIC RETRACTABLE PREPUCE & BILOBED SCROTUM
  // =========================================================================
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3b193,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.012,
    roughness: 0.48,
    clearcoat: 0.06,
    side: THREE.DoubleSide,
  });
  const prepuceMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0ac8e,
    map: tex.skin,
    bumpMap: tex.skinBump,
    bumpScale: 0.014,
    roughness: 0.46,
    clearcoat: 0.08,
    side: THREE.DoubleSide,
  });
  const scarMat = new THREE.MeshPhysicalMaterial({ color: 0xb97076, roughness: 0.48 });
  const scrotumSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xd2977b,
    map: tex.scrotum,
    bumpMap: tex.scrotumBump,
    bumpScale: 0.022,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });

  const skinPenis = makePenisCoaxialFrame(layers.skin);

  const shaftSkinMesh = new THREE.Mesh(
    createAnatomicalShaftGeometry({ topRadius: 0.212, botRadius: 0.165, yTop: 0.42, yBot: -0.36 }),
    skinMat
  );
  tagTree(shaftSkinMesh, 'Penile Shaft Skin & Dartos Fascia', 'dorsal_nvb');
  skinPenis.inner.add(shaftSkinMesh);

  const prepuceHolder = new THREE.Group();
  prepuceHolder.position.set(0, -0.36, 0);
  skinPenis.inner.add(prepuceHolder);
  let prepuceMesh = null;

  const circScarRing = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.0085, 10, 40), scarMat);
  circScarRing.rotation.x = Math.PI / 2;
  circScarRing.position.set(0, -0.32, 0);
  circScarRing.visible = false;
  tagTree(circScarRing, 'Healed Circumcision Scar (~5 mm Inner Mucosal Cuff)', 'prepuce');
  skinPenis.inner.add(circScarRing);

  const scrotumMesh = new THREE.Mesh(
    createAnatomicalScrotumGeometry({ width: 0.34, height: 1.02, depth: 0.38 }),
    scrotumSkinMat
  );
  scrotumMesh.rotation.y = -Math.PI / 2;
  scrotumMesh.position.set(-0.20, -0.58, 0);
  tagTree(scrotumMesh, 'Bilobed Rugose Scrotum & Dartos Muscle (~35°C)', 'testis');
  layers.skin.add(scrotumMesh);

  // =========================================================================
  // 5. GONADS, EPIDIDYMIS, VAS DEFERENS & SPERMATIC CORD
  // =========================================================================
  const testisMat = new THREE.MeshPhysicalMaterial({ color: 0xf4dfe3, map: tex.albuginea, bumpMap: tex.skinBump, bumpScale: 0.005, roughness: 0.30, clearcoat: 0.28 });
  const epiMat = new THREE.MeshPhysicalMaterial({ color: 0xdc98a1, bumpMap: tex.skinBump, bumpScale: 0.012, roughness: 0.38, clearcoat: 0.16 });
  const vasMat = new THREE.MeshPhysicalMaterial({ color: 0xf2cca4, roughness: 0.38 });
  const cordSheathMat = new THREE.MeshPhysicalMaterial({ color: 0xe7c4ae, roughness: 0.48, transparent: true, opacity: 0.22, depthWrite: false });

  [-1, 1].forEach((side) => {
    const z = side * 0.185;
    const yDrop = side > 0 ? -0.05 : 0.02;

    const testis = new THREE.Mesh(new THREE.SphereGeometry(0.168, 30, 22), testisMat);
    testis.scale.set(0.84, 1.18, 0.76);
    testis.position.set(-0.21, -0.74 + yDrop, z);
    testis.rotation.z = -0.10;
    tagTree(testis, side > 0 ? 'Left Testis (Tunica Albuginea — Hangs Lower)' : 'Right Testis (Tunica Albuginea)', 'testis');

    const epiCaput = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 14), epiMat);
    epiCaput.scale.set(1.18, 0.86, 0.86);
    epiCaput.position.set(-0.17, -0.53 + yDrop, z);
    tagTree(epiCaput, 'Epididymis — Caput (Head)', 'epididymis');

    const epiTube = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.17, -0.53 + yDrop, z),
          new THREE.Vector3(-0.075, -0.66 + yDrop, z),
          new THREE.Vector3(-0.075, -0.82 + yDrop, z),
          new THREE.Vector3(-0.14, -0.91 + yDrop, z),
        ]),
        24,
        0.030,
        12,
        false
      ),
      epiMat
    );
    tagTree(epiTube, 'Epididymis — Corpus (Body) & Cauda (Tail)', 'epididymis');

    const vasTube = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.14, -0.91 + yDrop, z),
          new THREE.Vector3(-0.14, -0.24, z * 0.90),
          new THREE.Vector3(-0.34, 0.44, z * 0.68),
          new THREE.Vector3(-0.08, 0.78, z * 0.48),
          new THREE.Vector3(0.26, 0.70, z * 0.34),
          new THREE.Vector3(0.32, 0.34, z * 0.20),
          new THREE.Vector3(0.16, 0.18, z * 0.10),
        ]),
        48,
        0.019,
        10,
        false
      ),
      vasMat
    );
    tagTree(vasTube, 'Vas Deferens (Ductus Deferens)', 'spermatic_cord');

    const cordSheath = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.15, -0.52 + yDrop, z),
          new THREE.Vector3(-0.14, -0.18, z * 0.90),
          new THREE.Vector3(-0.28, 0.24, z * 0.78),
        ]),
        18,
        0.054,
        12,
        false
      ),
      cordSheathMat
    );
    tagTree(cordSheath, 'Spermatic Cord Fascial Sheath', 'spermatic_cord');

    layers.gonads.add(testis, epiCaput, epiTube, vasTube, cordSheath);
  });

  // =========================================================================
  // 6. VASCULATURE & COAXIAL DORSAL NEUROVASCULAR BUNDLE (DEEP TO BUCK'S!)
  // =========================================================================
  const artMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.30, clearcoat: 0.28 });
  const veinMat = new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.32, clearcoat: 0.25 });
  const nerveMat = new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.36 });

  [-1, 1].forEach((side) => {
    const z = side * 0.185;
    const yDrop = side > 0 ? -0.05 : 0.02;

    const testArt = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.10, 1.05, side * 0.14),
          new THREE.Vector3(-0.16, 0.62, side * 0.22),
          new THREE.Vector3(-0.24, 0.14, z * 0.92),
          new THREE.Vector3(-0.16, -0.34, z * 0.96),
          new THREE.Vector3(-0.18, -0.62 + yDrop, z),
        ]),
        36,
        0.016,
        10,
        false
      ),
      artMat
    );
    tagTree(testArt, 'Testicular Artery (from Abdominal Aorta L2)', 'spermatic_cord');
    layers.vascular.add(testArt);

    for (let strand = 0; strand < 2; strand++) {
      const pts = [];
      for (let i = 0; i <= 22; i++) {
        const t = i / 22;
        const y = -0.60 + yDrop + t * 1.62;
        const ang = t * Math.PI * 6 + strand * Math.PI;
        const r = t < 0.55 ? 0.028 : 0.012;
        const bx = THREE.MathUtils.lerp(-0.17, 0.06, Math.max(0, (t - 0.35) / 0.65));
        const bz = THREE.MathUtils.lerp(z, side * 0.18, t);
        pts.push(new THREE.Vector3(bx + Math.cos(ang) * r, y, bz + Math.sin(ang) * r));
      }
      const pamp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.013, 8, false), veinMat);
      tagTree(pamp, 'Pampiniform Venous Plexus & Testicular Vein', 'spermatic_cord');
      layers.vascular.add(pamp);
    }
  });

  // Coaxial Dorsal Penile Neurovascular Bundle (tucked cleanly inside Shaft Skin over Corpora Cavernosa!)
  const ddv = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.18, 0.14, 0),
        penisLocalToWorld(0, 0.34, 0.118),
        penisLocalToWorld(0, -0.02, 0.114),
        penisLocalToWorld(0, -0.38, 0.110),
      ]),
      24,
      0.013,
      8,
      false
    ),
    veinMat
  );
  tagTree(ddv, 'Deep Dorsal Vein of Penis (Midline Deep to Buck’s Fascia)', 'dorsal_nvb');
  layers.vascular.add(ddv);

  [-1, 1].forEach((side) => {
    const dArt = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, 0.12, side * 0.042),
          penisLocalToWorld(side * 0.036, 0.34, 0.112),
          penisLocalToWorld(side * 0.034, -0.02, 0.108),
          penisLocalToWorld(side * 0.030, -0.38, 0.102),
        ]),
        22,
        0.010,
        8,
        false
      ),
      artMat
    );
    tagTree(dArt, 'Dorsal Artery of Penis (End-Artery)', 'dorsal_nvb');

    const dNerve = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, 0.10, side * 0.078),
          penisLocalToWorld(side * 0.068, 0.34, 0.100),
          penisLocalToWorld(side * 0.064, -0.02, 0.096),
          penisLocalToWorld(side * 0.056, -0.38, 0.090),
        ]),
        22,
        0.009,
        8,
        false
      ),
      nerveMat
    );
    tagTree(dNerve, 'Dorsal Nerve of Penis (10 & 2 o’clock DPNB Target)', 'dorsal_nvb');
    layers.vascular.add(dArt, dNerve);
  });

  // =========================================================================
  // 7. PERINEAL FLOOR MUSCLES: BULBOSPONGIOSUS, ISCHIOCAVERNOSUS & PERINEAL BODY
  // =========================================================================
  const muscleMat = new THREE.MeshPhysicalMaterial({ color: 0xb23939, map: tex.muscle, bumpMap: tex.muscleBump, bumpScale: 0.018, roughness: 0.48 });

  const bulboMuscle = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), muscleMat);
  bulboMuscle.scale.set(1.36, 0.72, 1.06);
  bulboMuscle.position.set(0.08, -0.18, 0);
  tagTree(bulboMuscle, 'Bulbospongiosus Muscle', 'perineal_muscles');
  layers.muscles.add(bulboMuscle);

  [-1, 1].forEach((side) => {
    const ischio = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.32, -0.18, side * 0.42),
          new THREE.Vector3(0.06, -0.09, side * 0.24),
          new THREE.Vector3(-0.14, -0.04, side * 0.14),
        ]),
        18,
        0.052,
        12,
        false
      ),
      muscleMat
    );
    tagTree(ischio, 'Ischiocavernosus Muscle (Covers Penile Crus)', 'perineal_muscles');
    layers.muscles.add(ischio);
  });

  const perinealBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xd6b5a5, roughness: 0.6 })
  );
  perinealBody.position.set(0.34, -0.26, 0);
  tagTree(perinealBody, 'Perineal Body (Central Fibromuscular Hub)', 'perineal_muscles');
  layers.muscles.add(perinealBody);

  // =========================================================================
  // 8. CLINICAL 3D CALLOUT PINS WITH EXACT WORLD ANATOMICAL ANCHORS
  // =========================================================================
  const pinGroup = new THREE.Group();
  root.add(pinGroup);
  const addPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    pinGroup.add(p);
    return p;
  };

  const pShaftMid = penisLocalToWorld(0, 0.04, 0.04);
  const pNvbMid = penisLocalToWorld(0, -0.08, 0.115);
  const pGlansTip = penisLocalToWorld(0, -0.62, 0.04);

  addPin('Urinary Bladder (NIH CT)', [0.16, 0.94, 0.14], [0.08, 0.56, 0.04], '#d97706', 'bladder');
  addPin('Prostate & Seminal Vesicles (NIH CT)', [0.92, 0.42, 0.14], [0.22, 0.16, 0.04], '#e11d48', 'prostate');
  addPin('Rectum (DRE Landmark)', [0.98, -0.08, 0.08], [0.64, 0.06, 0], '#b45309', 'rectum');
  addPin('Male Bony Pelvis (NIH CT)', [-0.78, 0.66, -0.18], [-0.36, 0.36, 0], '#64748b', 'pelvis');
  addPin('Vas Deferens & Spermatic Cord', [-0.56, 0.90, 0.24], [-0.24, 0.52, 0.14], '#2563eb', 'spermatic_cord');
  addPin('Corpora Cavernosa & Crura', [-0.94, 0.14, 0.20], [pShaftMid.x, pShaftMid.y, pShaftMid.z], '#be123c', 'corpora_cavernosa');
  addPin('Dorsal Neurovascular Bundle', [-1.02, -0.34, 0.18], [pNvbMid.x, pNvbMid.y, pNvbMid.z], '#ca8a04', 'dorsal_nvb');
  addPin('Bulb & Bulbospongiosus', [0.46, -0.58, 0.16], [0.08, -0.18, 0], '#b91c1c', 'perineal_muscles');
  addPin('Glans, Corona & Prepuce', [-1.04, -0.92, 0.16], [pGlansTip.x, pGlansTip.y, pGlansTip.z], '#0369a1', 'glans');
  addPin('Testis & Epididymis', [0.24, -1.10, 0.26], [-0.18, -0.78, 0.18], '#0f766e', 'testis');

  // =========================================================================
  // 9. INTERACTIVE STATE UPDATERS
  // =========================================================================
  function updatePrepuceGeometry() {
    if (prepuceMesh) {
      prepuceHolder.remove(prepuceMesh);
      prepuceMesh.geometry.dispose();
      prepuceMesh = null;
    }

    if (state.circumcised) {
      circScarRing.visible = true;
      glansMesh.material = glansDryMat;
      frenulumMesh.visible = true;
    } else {
      circScarRing.visible = false;
      glansMesh.material = glansMoistMat;
      const geo = createAnatomicalPrepuceGeometry({
        shaftRadius: 0.166,
        glansMaxRadius: 0.206,
        glansLength: 0.48,
        retraction: state.retraction,
        apertureFactor: 1.0,
      });
      prepuceMesh = new THREE.Mesh(geo, prepuceMat);
      tagTree(prepuceMesh, 'Intact Prepuce / Foreskin (Double-Layered Fold)', 'prepuce');
      prepuceHolder.add(prepuceMesh);
      frenulumMesh.visible = state.retraction > 0.35;
      applyLayerModes();
      applyClippingPlanes();
    }
  }

  function applyLayerModes() {
    Object.entries(layers).forEach(([key, grp]) => {
      const mode = state.layerModes[key] || 'on';
      grp.visible = mode !== 'off';
      grp.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m.userData.baseOpacity === undefined) {
            m.userData.baseOpacity = m.opacity !== undefined ? m.opacity : 1;
            m.userData.baseTransparent = Boolean(m.transparent);
          }
          if (mode === 'ghost') {
            m.transparent = true;
            m.opacity = key === 'pelvis' ? 0.20 : 0.22;
            m.depthWrite = false;
          } else {
            m.transparent = m.userData.baseTransparent;
            m.opacity = m.userData.baseOpacity;
            m.depthWrite = !m.transparent || m.opacity > 0.85;
          }
          m.needsUpdate = true;
        });
      });
    });
  }

  function applyExplode() {
    const e = state.explode;
    Object.entries(layers).forEach(([k, g]) => {
      const d = explodeDirs[k];
      g.position.set(d.x * e, d.y * e, d.z * e);
    });
  }

  function applyClippingPlanes() {
    const userPlanes = [];
    if (state.sliceSagittal) {
      sagPlane.constant = state.sliceSagVal;
      userPlanes.push(sagPlane);
    }
    if (state.sliceAxial) {
      axialPlane.constant = state.sliceAxialVal;
      userPlanes.push(axialPlane);
    }
    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m.userData.needsBodyClip) {
          m.clippingPlanes = [pelvicTopClip, bodyBottomClip, ...userPlanes];
        } else if (m.userData.needsPelvicTopClip) {
          m.clippingPlanes = [pelvicTopClip, ...userPlanes];
        } else {
          m.clippingPlanes = userPlanes;
        }
        m.needsUpdate = true;
      });
    });
  }

  updatePrepuceGeometry();
  applyLayerModes();

  return {
    root,
    state,
    defaultCamera: { pos: [0.28, 0.08, 3.95], target: [-0.08, -0.10, 0] },
    presets: {
      sagittal: { pos: [0.22, 0.06, 3.85], target: [-0.08, -0.10, 0] },
      anterior: { pos: [-3.45, 0.05, 0.65], target: [-0.15, -0.16, 0] },
      perineal: { pos: [-0.55, -2.95, 1.35], target: [-0.15, -0.35, 0] },
      posterior: { pos: [3.25, 0.35, 0.55], target: [0.10, 0.05, 0] },
      scrotal: { pos: [-1.15, -0.78, 1.75], target: [-0.24, -0.68, 0] },
    },
    onActivate() {
      ensureNihLoaded();
    },
    setCircumcised(val) {
      state.circumcised = Boolean(val);
      updatePrepuceGeometry();
    },
    setRetraction(val) {
      state.retraction = THREE.MathUtils.clamp(Number(val) || 0, 0, 1);
      updatePrepuceGeometry();
    },
    setLayerMode(layerKey, mode) {
      state.layerModes[layerKey] = mode;
      applyLayerModes();
    },
    setExplode(val) {
      state.explode = THREE.MathUtils.clamp(Number(val) || 0, 0, 1);
      applyExplode();
    },
    setSlice(axis, enabled, val) {
      if (axis === 'sagittal') {
        state.sliceSagittal = enabled;
        if (val !== undefined) state.sliceSagVal = val;
      } else {
        state.sliceAxial = enabled;
        if (val !== undefined) state.sliceAxialVal = val;
      }
      applyClippingPlanes();
    },
    update() {},
  };
}
