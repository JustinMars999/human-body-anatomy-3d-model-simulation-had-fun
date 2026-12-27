import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';
import { POCUS_VIEWS, CORONARY_PRESETS } from '../../data/cardiacPocusData.js';

function makeFlowPath(points, radius, color, opacity = 0.22) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 36, radius, 8, false);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  return { mesh: new THREE.Mesh(geo, mat), curve, mat };
}

/**
 * REAL NIH CT-Scanned Full-Body Cardiovascular Circulation Simulator:
 * Streams the genuine Visible Human 3D Heart (beating live at BPM!), Full Blood Vasculature Tree,
 * Translucent CT Lungs, and Glass Anatomical Body Shell — with live animated red (O₂) & blue (CO₂)
 * blood flow tracers synced to systole, diastole, and Cardiac Output!
 */
export function buildBloodFlowLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'BloodFlowLabRoot';

  const state = {
    bpm: 72,
    cutaway: false,
    playing: true,
    phase: 0,
    loaded: false,
    viewMode: 'circulation', // 'circulation' | 'ecg_valves' | 'pocus_echo'
    rhythm: 'sinus', // 'sinus' | 'afib' | 'avblock' | 'stemi' | 'vtach'
    pocusView: 'plax', // 'plax' | 'psax' | 'a4c' | 'a2c' | 'subcostal'
    pocusTerritory: 'normal', // 'normal' | 'lad' | 'rca' | 'lcx'
    ventPhase: 0,
  };

  // Master NIH CCF anatomical coordinate container (1.65× scale -> full body spans y: -1.50 to +1.50!)
  const SCALE = 1.65;
  const ccfGroup = new THREE.Group();
  ccfGroup.scale.setScalar(SCALE);
  ccfGroup.position.set(0.02, 0.02, 0);
  root.add(ccfGroup);

  // Heart beat pivot (centered at real NIH male heart center in meters: [0.018, 0.476, 0.037])
  const HEART_CENTER = new THREE.Vector3(0.018, 0.476, 0.037);
  const heartBeatPivot = new THREE.Group();
  heartBeatPivot.position.copy(HEART_CENTER);
  ccfGroup.add(heartBeatPivot);

  const heartMats = [];
  const lungMats = [];
  const skinMats = [];
  const vascMats = [];

  // Subtle loading beacon while NIH CT models stream from cdn.humanatlas.io
  const loadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.012, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xe11d48, transparent: true, opacity: 0.7 })
  );
  loadRing.position.set(0.03, 0.78, 0.06);
  root.add(loadRing);

  // Lazy-stream the 4 real NIH CT meshes on first visibility (saves bandwidth & RAM until tab opened!)
  let streamStarted = false;
  const ensureRealModelsLoaded = () => {
    if (streamStarted) return;
    streamStarted = true;

    const heartMeta = NIH_ORGANS.heart;
    const vascMeta = NIH_ORGANS.blood_vasculature;
    const lungMeta = NIH_ORGANS.lung;
    const skinMeta = NIH_ORGANS.skin_shell;

    // 1. REAL NIH CT-SCANNED HEART (mounted inside heartBeatPivot for realistic systole/diastole pulse!)
    loadNihAlignedOrgan({
      url: heartMeta.url,
      tr: heartMeta.tr,
      dim: heartMeta.dim,
      name: 'Heart (NIH Visible Human CT)',
      materialFn: (_n, origMat) => {
        const cloneOne = (m) => {
          const cm = m.clone();
          cm.roughness = 0.34;
          cm.metalness = 0.06;
          cm.transparent = true;
          cm.opacity = state.cutaway ? 0.38 : 0.96;
          cm.depthWrite = !state.cutaway;
          heartMats.push(cm);
          return cm;
        };
        return Array.isArray(origMat) ? origMat.map(cloneOne) : cloneOne(origMat);
      },
    })
      .then((model) => {
        model.position.sub(HEART_CENTER);
        heartBeatPivot.add(model);
        loadRing.visible = false;
        state.loaded = true;
      })
      .catch(() => {});

    // 2. REAL NIH CT-SCANNED FULL BLOOD VASCULATURE (Aorta, Venae Cavae, Carotids, Renal, Iliacs!)
    loadNihAlignedOrgan({
      url: vascMeta.url,
      tr: vascMeta.tr,
      dim: vascMeta.dim,
      name: 'Systemic Blood Vasculature (NIH CT)',
      materialFn: (meshName, origMat) => {
        const isVein = /vein|vena|jugular|cava|saphenous/i.test(meshName || '');
        const cloneOne = (m) => {
          const cm = m.clone();
          if (isVein) {
            cm.color = new THREE.Color(0x2563eb);
          } else if (cm.color) {
            // Enhance clinical arterial crimson clarity while keeping natural CT contrast
            cm.color.lerp(new THREE.Color(0xdc2626), 0.35);
          }
          cm.roughness = 0.3;
          cm.metalness = 0.08;
          vascMats.push(cm);
          return cm;
        };
        return Array.isArray(origMat) ? origMat.map(cloneOne) : cloneOne(origMat);
      },
    })
      .then((model) => {
        ccfGroup.add(model);
      })
      .catch(() => {});

    // 3. REAL NIH CT-SCANNED LUNGS (Translucent Glass Pulmonary Oxygenation Bed!)
    loadNihAlignedOrgan({
      url: lungMeta.url,
      tr: lungMeta.tr,
      dim: lungMeta.dim,
      name: 'Lungs — Pulmonary Circuit (NIH CT)',
      materialFn: (_n, origMat) => {
        const cloneOne = (m) => {
          const cm = m.clone();
          cm.color = new THREE.Color(0xf472b6);
          cm.roughness = 0.45;
          cm.transparent = true;
          cm.opacity = 0.16;
          cm.depthWrite = false;
          lungMats.push(cm);
          return cm;
        };
        return Array.isArray(origMat) ? origMat.map(cloneOne) : cloneOne(origMat);
      },
    })
      .then((model) => {
        ccfGroup.add(model);
      })
      .catch(() => {});

    // 4. REAL NIH CT-SCANNED MALE BODY CONTOUR (Subtle Clinical Glass Silhouette!)
    loadNihAlignedOrgan({
      url: skinMeta.url,
      tr: skinMeta.tr,
      dim: skinMeta.dim,
      name: 'Anatomical Body Contour (NIH CT)',
      materialFn: () => {
        const cm = new THREE.MeshPhysicalMaterial({
          color: 0x94a3b8,
          roughness: 0.42,
          metalness: 0.02,
          transparent: true,
          opacity: 0.09,
          depthWrite: false,
          side: THREE.FrontSide,
        });
        skinMats.push(cm);
        return cm;
      },
    })
      .then((model) => {
        ccfGroup.add(model);
      })
      .catch(() => {});
  };

  // === LIVE ANIMATED BLOOD FLOW TRACERS ALIGNED TO REAL NIH ANATOMICAL COORDINATES (meters) ===
  const particles = [];
  const rbcGeo = new THREE.SphereGeometry(0.011, 8, 8);
  const redDot = new THREE.MeshBasicMaterial({ color: 0xff2e4c });
  const blueDot = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const addFlowCircuit = (pts, radius, isRed, count, speed = 0.28, tubeOpacity = 0.22) => {
    const v = makeFlowPath(pts, radius, isRed ? 0xe11d48 : 0x2563eb, tubeOpacity);
    v.mesh.userData.anatomyLabel = isRed
      ? 'Oxygenated Systemic Artery (Red — High-Pressure O₂ Blood)'
      : 'Deoxygenated Systemic Vein (Blue — Venous Return to Heart)';
    ccfGroup.add(v.mesh);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(rbcGeo, isRed ? redDot : blueDot);
      m.userData.anatomyLabel = isRed
        ? 'Oxygenated Red Blood Cell (HbO₂ — Bright Crimson)'
        : 'Deoxygenated Red Blood Cell (Venous Return Carrying CO₂)';
      ccfGroup.add(m);
      particles.push({ mesh: m, curve: v.curve, t: i / count, speed });
    }
    return v;
  };

  // 1. Pulmonary Circuit (RV -> Left/Right Lungs -> LA) in exact NIH meter coordinates
  addFlowCircuit([[0.01, 0.49, 0.05], [-0.04, 0.53, 0.02], [-0.085, 0.50, -0.01]], 0.005, false, 8, 0.46, 0.16);
  addFlowCircuit([[0.01, 0.49, 0.05], [0.055, 0.53, 0.02], [0.095, 0.50, -0.01]], 0.005, false, 8, 0.46, 0.16);
  addFlowCircuit([[-0.085, 0.47, -0.02], [-0.03, 0.48, 0.01], [0.02, 0.49, 0.03]], 0.0045, true, 8, 0.46, 0.16);
  addFlowCircuit([[0.095, 0.47, -0.02], [0.055, 0.48, 0.01], [0.025, 0.49, 0.03]], 0.0045, true, 8, 0.46, 0.16);

  // 2. Carotid Arteries UP & Internal Jugular Veins DOWN (Neck & Brain)
  [-1, 1].forEach((s) => {
    addFlowCircuit([[0.0, 0.54, 0.01], [s * 0.026, 0.65, 0.0], [s * 0.035, 0.78, -0.01]], 0.004, true, 10, 0.38, 0.14);
    addFlowCircuit([[s * 0.046, 0.78, -0.015], [s * 0.04, 0.65, -0.005], [-0.018, 0.53, 0.02]], 0.004, false, 10, 0.34, 0.14);
  });

  // 3. Upper Limb Circulation (Subclavian -> Axillary -> Brachial -> Radial/Ulnar inside real NIH arms!)
  [-1, 1].forEach((s) => {
    addFlowCircuit(
      [
        [0.0, 0.55, 0.0],
        [s * 0.12, 0.57, -0.02],
        [s * 0.21, 0.52, -0.02],
        [s * 0.27, 0.32, -0.01],
        [s * 0.36, 0.14, 0.01],
        [s * 0.45, 0.02, 0.02],
      ],
      0.005,
      true,
      14,
      0.28,
      0.26
    );
    addFlowCircuit(
      [
        [s * 0.46, 0.01, 0.0],
        [s * 0.37, 0.14, -0.01],
        [s * 0.29, 0.32, -0.02],
        [s * 0.22, 0.51, -0.03],
        [s * 0.12, 0.55, -0.02],
        [-0.018, 0.52, 0.02],
      ],
      0.005,
      false,
      14,
      0.24,
      0.24
    );
  });

  // 4. Descending Thoracic & Abdominal Aorta + Inferior Vena Cava
  addFlowCircuit([[0.01, 0.52, 0.02], [0.025, 0.56, -0.01], [0.015, 0.36, -0.04], [0.005, 0.12, -0.03], [0.0, 0.01, -0.02]], 0.007, true, 16, 0.34, 0.14);
  addFlowCircuit([[-0.018, 0.01, -0.02], [-0.025, 0.16, -0.02], [-0.025, 0.36, -0.01], [-0.02, 0.48, 0.02]], 0.007, false, 16, 0.30, 0.14);

  // 5. Lower Limb Circulation (External Iliac -> Femoral -> Popliteal -> Tibial/Dorsalis Pedis inside real NIH legs!)
  [-1, 1].forEach((s) => {
    addFlowCircuit(
      [
        [0.0, 0.01, -0.02],
        [s * 0.075, -0.08, -0.01],
        [s * 0.095, -0.34, -0.01],
        [s * 0.095, -0.54, -0.04],
        [s * 0.10, -0.82, -0.01],
      ],
      0.006,
      true,
      18,
      0.22,
      0.26
    );
    addFlowCircuit(
      [
        [s * 0.115, -0.82, -0.02],
        [s * 0.115, -0.54, -0.05],
        [s * 0.115, -0.34, -0.02],
        [s * 0.09, -0.08, -0.02],
        [-0.018, 0.01, -0.02],
      ],
      0.006,
      false,
      18,
      0.19,
      0.24
    );
  });

  // === CLICKABLE 3D CLINICAL LABELS (CIRCULATION VIEW) ===
  const circLabelsGroup = new THREE.Group();
  root.add(circLabelsGroup);
  const vesselLabels = [
    { name: 'Carotid & Jugular (Brain)', pos: [0.12, 1.32, 0.06], color: '#dc2626', fn: 'Internal Carotid Arteries deliver 15–20% of cardiac output to the brain; Internal Jugular Veins drain venous blood back to the SVC.' },
    { name: 'Pulmonary Circuit (CT Lungs)', pos: [-0.36, 0.92, 0.06], color: '#ec4899', fn: 'Pulmonary Arteries carry deoxygenated (blue) blood from RV to lungs for O₂ pickup; Pulmonary Veins return bright red oxygenated blood to LA.' },
    { name: '4-Chamber Heart & Aortic Arch (NIH CT)', pos: [0.12, 0.80, 0.22], color: '#ef4444', fn: 'Real Visible Human CT heart (~5 L/min at rest). Left ventricle ejects oxygenated blood into the Aortic Arch at ~120/80 mmHg.' },
    { name: 'Brachial & Radial (Arm/Hand)', pos: [0.64, 0.44, 0.06], color: '#dc2626', fn: 'Subclavian → Axillary → Brachial Artery (blood pressure cuff site!) → Radial Artery (wrist pulse check!) supplying upper limb & hand.' },
    { name: 'Abdominal Aorta & IVC (NIH CT)', pos: [-0.12, 0.36, 0.12], color: '#2563eb', fn: 'Supplies liver, GI tract (Celiac T12, SMA L1, IMA L3), and kidneys (Renal arteries); IVC returns venous blood from lower body to Right Atrium.' },
    { name: 'Femoral & Tibial (Leg/Foot)', pos: [0.30, -0.56, 0.08], color: '#dc2626', fn: 'External Iliac → Femoral Artery (groin pulse & catheterization site) → Popliteal → Anterior/Posterior Tibial & Dorsalis Pedis (foot pulse!).' },
    { name: 'Deep Leg Veins (Muscle Pump)', pos: [-0.30, -0.92, 0.06], color: '#2563eb', fn: 'One-way venous valves + calf muscle contraction pump blood upward against gravity. Clots here cause Deep Vein Thrombosis (DVT).' },
  ];

  vesselLabels.forEach((vl) => {
    const pin = makePinLabel(vl.name, {
      color: vl.color,
      fn: vl.fn,
      onClick: () => onLabelSelect && onLabelSelect(vl.name, vl.fn),
    });
    pin.position.set(...vl.pos);
    circLabelsGroup.add(pin);
  });

  // =========================================================================
  // SUB-VIEW 2: ⚡ REAL NIH CT HEART ELECTRICAL CONDUCTION (SA -> AV -> HIS -> PURKINJE) & 4 VALVES!
  // =========================================================================
  const ecgGroup = new THREE.Group();
  ecgGroup.visible = false;
  root.add(ecgGroup);

  const ecgHeartPivot = new THREE.Group();
  ecgGroup.add(ecgHeartPivot);

  // Lazy-stream the REAL NIH Visible Human CT-Scanned 3D Heart as a translucent Ruby-Glass Myocardium!
  let ecgCtStarted = false;
  const ensureEcgHeartLoaded = () => {
    if (ecgCtStarted) return;
    ecgCtStarted = true;
    const heartMeta = NIH_ORGANS.heart;
    loadNihAlignedOrgan({
      url: heartMeta.url,
      tr: null,
      dim: heartMeta.dim,
      name: '4-Chamber Heart Cutaway — Electrical Conduction (NIH Visible Human CT)',
      materialFn: (_n, origMat) => {
        const cloneOne = (m) => {
          const cm = m.clone();
          cm.color = new THREE.Color(0xdc2648);
          cm.roughness = 0.34;
          cm.metalness = 0.04;
          cm.transparent = true;
          cm.opacity = 0.34;
          cm.depthWrite = false;
          return cm;
        };
        return Array.isArray(origMat) ? origMat.map(cloneOne) : cloneOne(origMat);
      },
    })
      .then((model) => {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        const sc = 2.35 / Math.max(sz.x, sz.y, sz.z, 0.001);
        model.scale.multiplyScalar(sc);
        model.updateMatrixWorld(true);
        const pb = new THREE.Box3().setFromObject(model);
        const pc = new THREE.Vector3();
        pb.getCenter(pc);
        model.position.sub(pc);
        ecgHeartPivot.add(model);
      })
      .catch(() => {});
  };

  // Separate container inside ecgHeartPivot for ECG conduction wires/sparks/valves (shown in ecg_valves, dimmed/hidden in pocus_echo!)
  const ecgConductionGroup = new THREE.Group();
  ecgHeartPivot.add(ecgConductionGroup);

  // --- GLOWING GOLDEN ELECTRICAL CONDUCTION SYSTEM MOUNTED INSIDE REAL NIH CT HEART! ---
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.72, roughness: 0.24 });
  const nodeGeo = new THREE.SphereGeometry(0.088, 18, 14);
  const saNode = new THREE.Mesh(nodeGeo, new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 0.95 }));
  saNode.position.set(-0.54, 0.50, 0.18);
  saNode.userData.anatomyLabel = 'SA Node (Sinoatrial Pacemaker at SVC/RA Junction — Fires 60–100 BPM · P Wave!)';

  const avNode = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xd97706, emissiveIntensity: 0.9 }));
  avNode.position.set(-0.10, 0.08, 0.16);
  avNode.userData.anatomyLabel = 'AV Node (0.12–0.20s Physiological Delay Lets Atria Fill Ventricles · PR Interval!)';
  ecgConductionGroup.add(saNode, avNode);

  // Internodal Tracts (Anterior/Middle/Posterior) + Bachmann's Bundle to Left Atrium
  const internodalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 0.50, 0.18),
    new THREE.Vector3(-0.38, 0.28, 0.22),
    new THREE.Vector3(-0.10, 0.08, 0.16),
  ]);
  const internodalMidCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 0.50, 0.18),
    new THREE.Vector3(-0.46, 0.18, 0.20),
    new THREE.Vector3(-0.10, 0.08, 0.16),
  ]);
  const bachmannCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.54, 0.50, 0.18),
    new THREE.Vector3(-0.08, 0.58, 0.16),
    new THREE.Vector3(0.46, 0.46, 0.12),
  ]);
  // Bundle of His -> Right Bundle Branch + Left Anterior/Posterior Fascicles + Purkinje Arborizations!
  const rbbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.10, 0.08, 0.16),
    new THREE.Vector3(-0.04, -0.10, 0.16),
    new THREE.Vector3(-0.16, -0.58, 0.18),
    new THREE.Vector3(-0.50, -0.66, 0.16),
    new THREE.Vector3(-0.62, -0.22, 0.14),
  ]);
  const lbbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.10, 0.08, 0.16),
    new THREE.Vector3(0.04, -0.10, 0.16),
    new THREE.Vector3(0.18, -0.64, 0.18),
    new THREE.Vector3(0.56, -0.68, 0.16),
    new THREE.Vector3(0.68, -0.18, 0.14),
  ]);
  const lpfCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, -0.10, 0.16),
    new THREE.Vector3(0.28, -0.44, 0.10),
    new THREE.Vector3(0.56, -0.34, 0.08),
  ]);
  const wireLabels = [
    'Internodal Atrial Conduction Tract (SA → AV Node)',
    'Internodal Atrial Conduction Tract (SA → AV Node)',
    'Bachmann’s Bundle (Left Atrial Conduction)',
    'Bundle of His & Right Bundle Branch (RV Conduction)',
    'Bundle of His & Left Bundle Branch (LV Conduction)',
    'Left Posterior Fascicle (Purkinje Network)',
  ];
  [internodalCurve, internodalMidCurve, bachmannCurve, rbbCurve, lbbCurve, lpfCurve].forEach((c, idx) => {
    const wm = new THREE.Mesh(new THREE.TubeGeometry(c, 26, idx >= 3 ? 0.024 : 0.017, 8, false), wireMat);
    wm.userData.anatomyLabel = wireLabels[idx];
    ecgConductionGroup.add(wm);
  });
  // Branching Purkinje Fiber twigs fanning into both Ventricular Walls!
  [
    [[-0.36, -0.62, 0.17], [-0.46, -0.44, 0.18]],
    [[-0.54, -0.50, 0.16], [-0.42, -0.34, 0.17]],
    [[0.36, -0.66, 0.17], [0.46, -0.46, 0.18]],
    [[0.58, -0.50, 0.16], [0.44, -0.32, 0.17]],
    [[0.08, -0.46, 0.17], [0.22, -0.38, 0.16]],
  ].forEach(([a, b]) => {
    const twig = new THREE.CatmullRomCurve3([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    const pm = new THREE.Mesh(new THREE.TubeGeometry(twig, 8, 0.011, 6, false), wireMat);
    pm.userData.anatomyLabel = 'Purkinje Fibers (Rapid Bottom-Up Ventricular Depolarization — QRS!)';
    ecgConductionGroup.add(pm);
  });

  // Animated Bright Electric Sparks Racing Down Conduction Pathways!
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const atrialSparks = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), sparkMat);
    ecgConductionGroup.add(m);
    return m;
  });
  const ventSparks = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), sparkMat);
    ecgConductionGroup.add(m);
    return m;
  });

  // --- ALL 4 ANIMATED 3D HEART VALVES (Tricuspid, Mitral, Pulmonary & Aortic Leaflets!) ---
  const makeValve = (pos, color, cusps, label) => {
    const vg = new THREE.Group();
    vg.position.set(...pos);
    vg.userData.anatomyLabel = label;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.017, 12, 32),
      new THREE.MeshPhysicalMaterial({ color: 0xe6dccb, roughness: 0.42, metalness: 0.04, clearcoat: 0.18 })
    );
    ring.rotation.x = Math.PI / 2;
    vg.add(ring);
    const flaps = [];
    const flapMat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, side: THREE.DoubleSide });
    for (let i = 0; i < cusps; i++) {
      const a = (i / cusps) * Math.PI * 2;
      const piv = new THREE.Group();
      piv.position.set(Math.cos(a) * 0.125, 0, Math.sin(a) * 0.125);
      piv.rotation.y = -a;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.095, 12, -Math.PI / 2, Math.PI), flapMat);
      leaf.rotation.x = Math.PI / 2;
      leaf.position.x = -0.055;
      leaf.userData.anatomyLabel = label;
      piv.add(leaf);
      vg.add(piv);
      flaps.push(piv);
    }
    ecgHeartPivot.add(vg);
    return { group: vg, flaps };
  };

  const tricuspidV = makeValve([-0.36, 0.06, 0.14], 0x38bdf8, 3, 'Tricuspid Valve (3 Cusps: RA → RV · Closes at S1 "Lub"!)');
  const mitralV = makeValve([0.36, 0.06, 0.12], 0xfb7185, 2, 'Mitral / Bicuspid Valve (2 Cusps: LA → LV · Closes at S1 "Lub"!)');
  const pulmonaryV = makeValve([-0.16, 0.28, 0.22], 0x60a5fa, 3, 'Pulmonary Semilunar Valve (RV → Lungs · Closes at S2 "Dub"!)');
  const aorticV = makeValve([0.14, 0.28, 0.08], 0xf43f5e, 3, 'Aortic Semilunar Valve (LV → Aorta · Closes at S2 "Dub"!)');

  // Crisp Non-Overlapping Clinical Pins for Heart ECG & Valves
  const ecgPinsGroup = new THREE.Group();
  ecgGroup.add(ecgPinsGroup);
  const addEcgPin = (text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    ecgPinsGroup.add(p);
  };
  addEcgPin('SA Node (Pacemaker · P Wave)', [-1.18, 0.72, 0.18], '#eab308', 'Primary pacemaker in Right Atrium (60–100 BPM). Depolarizes both atria creating the P Wave on ECG! Lost in Atrial Fibrillation.');
  addEcgPin('AV Node (0.1s Delay · PR Interval)', [-1.18, 0.06, 0.18], '#d97706', 'Delays impulse ~0.12–0.20s so Atria finish filling Ventricles. Blocked in 3rd-Degree Complete Heart Block (needs pacemaker!).');
  addEcgPin('Bundle of His & Purkinje Fibers', [1.14, -0.68, 0.18], '#ca8a04', 'Rapidly depolarizes Left & Right Ventricles apex-upward (~4 m/s!) producing the sharp QRS spike on ECG & forceful Systolic ejection!');
  addEcgPin('AV & Semilunar Valves (S1 / S2)', [1.14, 0.62, 0.18], '#e11d48', 'Heart Sounds: S1 ("Lub") = AV valves (Mitral + Tricuspid) snapping shut at Systole start; S2 ("Dub") = Semilunar valves (Aortic + Pulmonary) shutting at Diastole start!');

  // =========================================================================
  // SUB-VIEW 3: BEDSIDE CARDIAC POCUS / ECHOCARDIOGRAPHY 3D ULTRASOUND SECTOR & ISCHEMIA OVERLAY!
  // =========================================================================
  const pocusGroup = new THREE.Group();
  pocusGroup.visible = false;
  ecgGroup.add(pocusGroup);

  // Smoothly oriented 3D Ultrasound Fan Sector Plane + Phased-Array Probe
  const sectorPivot = new THREE.Group();
  pocusGroup.add(sectorPivot);

  // 66-degree Phased-Array Ultrasound Sector Plane (Origin at top-front probe apex, fanning through heart!)
  const FAN_R = 2.15;
  const FAN_HALF = 0.58; // ~66 deg total sector
  const sectorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(FAN_R, 36, -Math.PI / 2 - FAN_HALF, FAN_HALF * 2),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.21,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  sectorMesh.position.y = 1.08;
  sectorMesh.userData.anatomyLabel = 'Phased-Array 2D Ultrasound Sector Plane (2–5 MHz Cardiac POCUS Beam)';
  sectorPivot.add(sectorMesh);

  // Crisp Glowing Cyan Sector Border + Depth Arcs (5cm / 10cm / 15cm!)
  const borderPts = [new THREE.Vector3(0, 1.08, 0)];
  for (let i = 0; i <= 28; i++) {
    const a = -Math.PI / 2 - FAN_HALF + (i / 28) * FAN_HALF * 2;
    borderPts.push(new THREE.Vector3(Math.cos(a) * FAN_R, 1.08 + Math.sin(a) * FAN_R, 0));
  }
  borderPts.push(new THREE.Vector3(0, 1.08, 0));
  const sectorOutline = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(borderPts),
    new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.92 })
  );
  sectorPivot.add(sectorOutline);

  [0.72, 1.38, 1.95].forEach((r) => {
    const arcPts = [];
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI / 2 - FAN_HALF + (i / 24) * FAN_HALF * 2;
      arcPts.push(new THREE.Vector3(Math.cos(a) * r, 1.08 + Math.sin(a) * r, 0.004));
    }
    sectorPivot.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(arcPts),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
      )
    );
  });

  // Animated Sweep Scanline inside the 3D Ultrasound Sector
  const scanLinePts = [new THREE.Vector3(0, 1.08, 0.008), new THREE.Vector3(0, 1.08 - FAN_R, 0.008)];
  const scanLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(scanLinePts),
    new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 })
  );
  sectorPivot.add(scanLine);

  // Realistic Phased-Array Cardiac Ultrasound Transducer Probe at Sector Apex
  const probeGroup = new THREE.Group();
  probeGroup.position.set(0, 1.16, 0);
  probeGroup.scale.setScalar(0.68);
  const probeFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.12, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.25 })
  );
  const probeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.42, 18),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.3 })
  );
  probeBody.position.y = 0.24;
  // Glowing cyan orientation indicator dot on probe edge!
  const probeMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  probeMarker.position.set(0.13, 0.02, 0);
  probeMarker.userData.anatomyLabel = 'Probe Orientation Indicator Dot (Aligns with Screen Marker!)';
  probeGroup.add(probeFoot, probeBody, probeMarker);
  probeGroup.userData.anatomyLabel = 'Phased-Array Cardiac Ultrasound Transducer (2.5 MHz POCUS Probe)';
  sectorPivot.add(probeGroup);

  // 3D Myocardial Ischemia / Wall-Motion Abnormality Zone (soft translucent strain glow mounted on beating heart!)
  const ischemiaGroup = new THREE.Group();
  ischemiaGroup.visible = false;
  ecgHeartPivot.add(ischemiaGroup);
  const ischemiaCoreMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const ischemiaCore = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 22), ischemiaCoreMat);
  const ischemiaInner = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.34, depthWrite: false })
  );
  const ischemiaRingMat = new THREE.MeshBasicMaterial({
    color: 0xfca5a5,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
  });
  const ischemiaRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.009, 10, 48), ischemiaRingMat);
  ischemiaGroup.add(ischemiaCore, ischemiaInner, ischemiaRing);

  // Clean POCUS 3D Pins
  const pocusPinsGroup = new THREE.Group();
  pocusGroup.add(pocusPinsGroup);
  const addPocusPin = (text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    pocusPinsGroup.add(p);
  };
  addPocusPin('Ultrasound Sector Beam (2.5 MHz)', [1.18, 0.92, 0.16], '#0ea5e9', 'Phased-array footprint fits neatly between ribs to sweep a 2D cross-section through the heart in real time.');
  addPocusPin('Left Ventricle (17-Segment AHA)', [1.12, -0.58, 0.16], '#ef4444', 'LV myocardium is divided into 17 standardized AHA segments mapped to LAD, RCA, and LCx coronary territories.');
  addPocusPin('RV & Interventricular Septum', [-1.18, -0.22, 0.16], '#38bdf8', 'Anterior-most cardiac chamber directly behind sternum; diastolic collapse signals Cardiac Tamponade, and septal flattening ("D-sign") signals Massive PE.');

  const targetSectorPos = new THREE.Vector3(0.04, -0.02, 0.22);
  const targetSectorQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, -0.35, -0.58));

  const syncPocusTargets = () => {
    const pv = POCUS_VIEWS[state.pocusView] || POCUS_VIEWS.plax;
    targetSectorPos.set(...pv.planePos);
    targetSectorQuat.setFromEuler(new THREE.Euler(...pv.planeRot));

    const pres = CORONARY_PRESETS[state.pocusTerritory] || CORONARY_PRESETS.normal;
    if (state.viewMode === 'pocus_echo' && pres.ischemiaPos) {
      ischemiaGroup.visible = true;
      ischemiaGroup.position.set(...pres.ischemiaPos);
      ischemiaCoreMat.color.set(pres.color);
      const lbl = `${pres.title} — LVEF ${pres.lvef}% · WMSI ${pres.wmsi} (${pres.ecgLeads})`;
      ischemiaCore.userData.anatomyLabel = lbl;
      ischemiaRing.userData.anatomyLabel = lbl;
    } else {
      ischemiaGroup.visible = false;
    }
  };

  const applyViewMode = () => {
    const isEcg = state.viewMode === 'ecg_valves';
    const isPocus = state.viewMode === 'pocus_echo';
    const isHeartDetail = isEcg || isPocus;
    ccfGroup.visible = !isHeartDetail;
    circLabelsGroup.visible = !isHeartDetail;
    loadRing.visible = !isHeartDetail && !state.loaded;
    ecgGroup.visible = isHeartDetail;
    ecgConductionGroup.visible = isEcg;
    ecgPinsGroup.visible = isEcg;
    pocusGroup.visible = isPocus;
    syncPocusTargets();
  };

  const setParams = (params) => {
    if (typeof params.bpm === 'number') state.bpm = params.bpm;
    if (typeof params.playing === 'boolean') state.playing = params.playing;
    if (typeof params.pocusView === 'string' && POCUS_VIEWS[params.pocusView]) {
      state.pocusView = params.pocusView;
      syncPocusTargets();
    }
    if (typeof params.pocusTerritory === 'string' && CORONARY_PRESETS[params.pocusTerritory]) {
      state.pocusTerritory = params.pocusTerritory;
      syncPocusTargets();
    }
    if (typeof params.viewMode === 'string') {
      state.viewMode = params.viewMode;
      applyViewMode();
    }
    if (typeof params.rhythm === 'string') state.rhythm = params.rhythm;
    if (typeof params.cutaway === 'boolean') {
      state.cutaway = params.cutaway;
      heartMats.forEach((m) => {
        m.transparent = true;
        m.opacity = state.cutaway ? 0.36 : 0.96;
        m.depthWrite = !state.cutaway;
        m.needsUpdate = true;
      });
      skinMats.forEach((m) => {
        m.opacity = state.cutaway ? 0.04 : 0.09;
        m.needsUpdate = true;
      });
    }
  };

  const computeEcgValue = (ph, vPh) => {
    const g = (x, mu, sig) => Math.exp(-0.5 * Math.pow((x - mu) / sig, 2));
    if (state.rhythm === 'afib') {
      // Chaotic fibrillatory f-waves + irregular QRS!
      const fib = Math.sin(ph * 48) * 0.06 + Math.cos(ph * 73) * 0.05;
      const qrs = -0.18 * g(vPh, 0.28, 0.014) + 1.08 * g(vPh, 0.31, 0.015) - 0.24 * g(vPh, 0.34, 0.014);
      const tW = 0.26 * g(vPh, 0.56, 0.045);
      return fib + qrs + tW;
    }
    if (state.rhythm === 'avblock') {
      // Independent P waves (atrial) + slow dissociated Ventricular escape QRS!
      const pW = 0.20 * g(ph, 0.14, 0.032);
      const qrs = -0.18 * g(vPh, 0.30, 0.020) + 0.95 * g(vPh, 0.34, 0.024) - 0.28 * g(vPh, 0.39, 0.022);
      const tW = 0.25 * g(vPh, 0.62, 0.055);
      return pW + qrs + tW;
    }
    if (state.rhythm === 'stemi') {
      // Acute STEMI: Classic convex "Tombstone" ST-Segment Elevation!
      const pW = 0.17 * g(ph, 0.13, 0.030);
      const qW = -0.22 * g(ph, 0.27, 0.014); // Pathological Q wave!
      const rW = 1.02 * g(ph, 0.30, 0.016);
      const stElev = 0.54 * g(ph, 0.42, 0.075); // Elevated ST dome merging into T wave!
      const tW = 0.32 * g(ph, 0.54, 0.052);
      return pW + qW + rW + stElev + tW;
    }
    if (state.rhythm === 'vtach') {
      // Rapid Wide-Complex Monomorphic Ventricular Tachycardia (165 BPM)!
      const wideQrs = 0.98 * g(vPh, 0.32, 0.085) - 0.58 * g(vPh, 0.60, 0.095);
      return wideQrs;
    }
    // Classic Normal Sinus P-QRS-T waveform!
    const pW = 0.18 * g(ph, 0.14, 0.032);
    const qW = -0.14 * g(ph, 0.29, 0.012);
    const rW = 1.12 * g(ph, 0.32, 0.014);
    const sW = -0.24 * g(ph, 0.35, 0.012);
    const tW = 0.28 * g(ph, 0.58, 0.048);
    return pW + qW + rW + sW + tW;
  };

  const update = (time, dt) => {
    if (root.visible && !streamStarted && state.viewMode === 'circulation') {
      ensureRealModelsLoaded();
    }
    if (root.visible && ecgGroup.visible && !ecgCtStarted) {
      ensureEcgHeartLoaded();
    }
    if (loadRing.visible) {
      loadRing.rotation.z = time * 2.5;
    }
    if (!state.playing) return;

    const effBpm =
      state.rhythm === 'afib' ? 118
      : state.rhythm === 'stemi' ? 98
      : state.rhythm === 'vtach' ? 165
      : state.bpm;
    const freq = effBpm / 60;
    state.phase = (state.phase + dt * freq) % 1.0;

    // Ventricular phase (matches atrial in Sinus/STEMI, irregular in AFib, slow 38 BPM escape in 3rd-Degree AV Block, rapid 165 BPM in VTach!)
    if (state.rhythm === 'avblock') {
      state.ventPhase = (state.ventPhase + dt * (38 / 60)) % 1.0;
    } else if (state.rhythm === 'afib') {
      const jitter = 0.82 + 0.36 * Math.sin(time * 2.3);
      state.ventPhase = (state.ventPhase + dt * (95 / 60) * jitter) % 1.0;
    } else if (state.rhythm === 'vtach') {
      state.ventPhase = (state.ventPhase + dt * (165 / 60)) % 1.0;
    } else {
      state.ventPhase = state.phase;
    }

    const vPh = state.ventPhase;
    const aBeat = Math.exp(-Math.pow((state.phase - 0.14) / 0.06, 2));
    const vBeat = Math.exp(-Math.pow((vPh - 0.34) / 0.09, 2));
    const sX = 1.0 - vBeat * 0.09 + aBeat * 0.03;
    const sY = 1.0 - vBeat * 0.06 - aBeat * 0.03;
    const sZ = 1.0 - vBeat * 0.09 + aBeat * 0.02;

    if (ccfGroup.visible) {
      heartBeatPivot.scale.set(sX, sY, sZ);
      const surge = 0.65 + vBeat * 1.3;
      const sf = (state.bpm / 72) * surge;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.t = (p.t + p.speed * dt * sf) % 1.0;
        p.curve.getPointAt(p.t, p.mesh.position);
      }
    }

    if (ecgGroup.visible) {
      const pres = CORONARY_PRESETS[state.pocusTerritory] || CORONARY_PRESETS.normal;
      const contractScale = state.viewMode === 'pocus_echo' ? pres.contractility : 1.0;
      const pSX = 1.0 - vBeat * 0.09 * contractScale + aBeat * 0.03;
      const pSY = 1.0 - vBeat * 0.06 * contractScale - aBeat * 0.03;
      const pSZ = 1.0 - vBeat * 0.09 * contractScale + aBeat * 0.02;
      ecgHeartPivot.scale.set(pSX, pSY, pSZ);

      if (pocusGroup.visible) {
        const lerpF = Math.min(1, dt * 7.5);
        sectorPivot.position.lerp(targetSectorPos, lerpF);
        sectorPivot.quaternion.slerp(targetSectorQuat, lerpF);
        // Subtle live ultrasound beam sweep across the 66° phased-array fan
        const sweepA = -Math.PI / 2 + Math.sin(time * 3.8) * (FAN_HALF * 0.92);
        const posAttr = scanLine.geometry.attributes.position;
        posAttr.setXYZ(1, Math.cos(sweepA) * FAN_R, 1.08 + Math.sin(sweepA) * FAN_R, 0.008);
        posAttr.needsUpdate = true;
        if (ischemiaGroup.visible) {
          const pulse = 1.0 + 0.14 * Math.sin(time * 5.2);
          ischemiaCore.scale.setScalar(pulse);
          ischemiaRing.scale.setScalar(1.0 + 0.18 * Math.sin(time * 5.2 + 0.7));
          ischemiaRing.rotation.y = time * 1.1;
          ischemiaRing.rotation.x = Math.PI * 0.35 + Math.sin(time * 1.4) * 0.2;
        }
      }

      if (ecgConductionGroup.visible) {
        // SA Node & Atrial Sparks (P wave!)
        saNode.scale.setScalar(1.0 + aBeat * 0.45);
        const atT = THREE.MathUtils.clamp((state.phase - 0.04) / 0.18, 0, 1);
        if (state.rhythm === 'afib') {
          atrialSparks[0].visible = true;
          atrialSparks[1].visible = true;
          internodalCurve.getPointAt((time * 4.7) % 1, atrialSparks[0].position);
          bachmannCurve.getPointAt((time * 6.3 + 0.4) % 1, atrialSparks[1].position);
        } else {
          const showAt = state.phase >= 0.04 && state.phase <= 0.24;
          atrialSparks[0].visible = showAt;
          atrialSparks[1].visible = showAt;
          if (showAt) {
            internodalCurve.getPointAt(atT, atrialSparks[0].position);
            bachmannCurve.getPointAt(atT, atrialSparks[1].position);
          }
        }

        // AV Node delay glow & Bundle of His -> Purkinje Ventricular Sparks (QRS complex!)
        const avGlow = Math.exp(-Math.pow((vPh - 0.24) / 0.05, 2));
        avNode.scale.setScalar(1.0 + avGlow * 0.48);
        const showVent = vPh >= 0.26 && vPh <= 0.46;
        const vT = THREE.MathUtils.clamp((vPh - 0.26) / 0.20, 0, 1);
        ventSparks[0].visible = showVent;
        ventSparks[1].visible = showVent;
        if (showVent) {
          rbbCurve.getPointAt(vT, ventSparks[0].position);
          lbbCurve.getPointAt(vT, ventSparks[1].position);
        }
      }

      // Animate ALL 4 Heart Valves (Systole: AV valves SHUT [S1 Lub], Semilunar valves OPEN; Diastole: AV valves OPEN, Semilunar SHUT [S2 Dub]!)
      const isSystole = vPh >= 0.30 && vPh <= 0.56;
      const avOpenAng = isSystole ? 0.05 : 0.72;
      const semiOpenAng = isSystole ? -0.78 : -0.04;
      [tricuspidV, mitralV].forEach((v) => v.flaps.forEach((f) => (f.rotation.z = avOpenAng)));
      [pulmonaryV, aorticV].forEach((v) => v.flaps.forEach((f) => (f.rotation.z = semiOpenAng)));
    }
  };

  const getTelemetry = () => {
    const effBpm = state.viewMode === 'ecg_valves'
      ? (state.rhythm === 'avblock' ? 38 : state.rhythm === 'afib' ? 118 : state.rhythm === 'stemi' ? 98 : state.rhythm === 'vtach' ? 165 : state.bpm)
      : state.bpm;
    const co = ((effBpm * (state.rhythm === 'vtach' ? 32 : 70)) / 1000).toFixed(1);
    const vPh = state.ventPhase;
    const heartSound = vPh >= 0.28 && vPh <= 0.40 ? 'S1 LUB' : vPh >= 0.54 && vPh <= 0.66 ? 'S2 DUB' : 'DIASTOLE';
    const phase =
      state.viewMode === 'ecg_valves'
        ? state.rhythm === 'stemi' && vPh >= 0.34 && vPh <= 0.56
          ? 'ST Elevation (Myocardial Injury!)'
          : state.rhythm === 'vtach'
          ? 'Wide-Complex VTach (Emergency!)'
          : vPh < 0.22
          ? 'P Wave · Atrial Contraction'
          : vPh < 0.30
          ? 'PR Segment · AV Node Delay'
          : vPh < 0.48
          ? 'QRS · Systole (S1 "Lub")'
          : vPh < 0.68
          ? 'T Wave · Repolarize (S2 "Dub")'
          : 'Diastolic Filling'
        : state.phase < 0.2
        ? 'Atrial Systole'
        : state.phase < 0.48
        ? 'Ventricular Systole'
        : 'Diastole';
    // Build an instant full-width 160-point sliding 2.4s Lead II ECG strip synchronized to live phase!
    const ecgStrip = [];
    if (state.viewMode === 'ecg_valves') {
      const aFreq = (state.rhythm === 'afib' ? 118 : state.rhythm === 'stemi' ? 98 : state.rhythm === 'vtach' ? 165 : state.bpm) / 60;
      const vFreq = state.rhythm === 'avblock' ? 38 / 60 : state.rhythm === 'afib' ? 98 / 60 : state.rhythm === 'vtach' ? 165 / 60 : aFreq;
      const spanSec = 2.4;
      const N = 160;
      for (let i = 0; i < N; i++) {
        const dtBack = ((N - 1 - i) / (N - 1)) * spanSec;
        const pSample = (((state.phase - dtBack * aFreq) % 1) + 1) % 1;
        const vJitter = state.rhythm === 'afib' ? 0.06 * Math.sin(dtBack * 5.2) : 0;
        const vSample = (((vPh - dtBack * vFreq + vJitter) % 1) + 1) % 1;
        ecgStrip.push(computeEcgValue(pSample, vSample));
      }
    }
    return {
      bpm: effBpm,
      cardiacOutput: `${co} L/min`,
      cyclePhase: phase,
      heartSound,
      viewMode: state.viewMode,
      rhythm: state.rhythm,
      ecgVal: computeEcgValue(state.phase, vPh),
      ecgStrip,
    };
  };

  const getPocusCamera = (viewId) => {
    const pv = POCUS_VIEWS[viewId] || POCUS_VIEWS.plax;
    return { pos: pv.camPos, target: pv.camTarget };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    getPocusCamera,
    defaultCamera: { pos: [0.18, 0.28, 4.65], target: [0.02, 0.22, 0] },
    heartCamera: { pos: [0.12, 0.88, 0.95], target: [0.05, 0.80, 0.05] },
    ecgCamera: { pos: [0.02, 0.12, 4.25], target: [0.0, 0.06, 0] },
    pocusCamera: { pos: [1.35, 0.45, 3.85], target: [0.02, 0.02, 0.0] },
  };
}
