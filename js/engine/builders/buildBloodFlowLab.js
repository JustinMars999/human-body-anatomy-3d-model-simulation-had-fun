import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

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
    ccfGroup.add(v.mesh);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(rbcGeo, isRed ? redDot : blueDot);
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

  // === CLICKABLE 3D CLINICAL LABELS ===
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
      onClick: () => onLabelSelect && onLabelSelect(vl.name, vl.fn),
    });
    pin.position.set(...vl.pos);
    root.add(pin);
  });

  const setParams = (params) => {
    if (typeof params.bpm === 'number') state.bpm = params.bpm;
    if (typeof params.playing === 'boolean') state.playing = params.playing;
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

  const update = (time, dt) => {
    // Stream real NIH CT models automatically when Blood tab becomes visible!
    if (root.visible && !streamStarted) {
      ensureRealModelsLoaded();
    }
    if (loadRing.visible) {
      loadRing.rotation.z = time * 2.5;
    }
    if (!state.playing) return;

    const freq = state.bpm / 60;
    state.phase = (state.phase + dt * freq) % 1.0;

    // Realistic physiological cardiac cycle: Atrial kick (0.12) + Ventricular Systole contraction (0.32)!
    const aBeat = Math.exp(-Math.pow((state.phase - 0.12) / 0.06, 2));
    const vBeat = Math.exp(-Math.pow((state.phase - 0.32) / 0.09, 2));
    const sX = 1.0 - vBeat * 0.09 + aBeat * 0.03;
    const sY = 1.0 - vBeat * 0.06 - aBeat * 0.03;
    const sZ = 1.0 - vBeat * 0.09 + aBeat * 0.02;
    heartBeatPivot.scale.set(sX, sY, sZ);

    const surge = 0.65 + vBeat * 1.3;
    const sf = (state.bpm / 72) * surge;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.t = (p.t + p.speed * dt * sf) % 1.0;
      p.curve.getPointAt(p.t, p.mesh.position);
    }
  };

  const getTelemetry = () => {
    const co = ((state.bpm * 70) / 1000).toFixed(1);
    const phase = state.phase < 0.2 ? 'Atrial Systole' : state.phase < 0.48 ? 'Ventricular Systole' : 'Diastole';
    return { bpm: state.bpm, cardiacOutput: `${co} L/min`, cyclePhase: phase };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.18, 0.22, 4.15], target: [0.02, 0.12, 0] },
    heartCamera: { pos: [0.12, 0.88, 0.95], target: [0.05, 0.80, 0.05] },
  };
}
