import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

function makeVessel(points, radius, color, opacity = 0.72) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 36, radius, 10, false);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.28,
    metalness: 0.05,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
  });
  return { mesh: new THREE.Mesh(geo, mat), curve, mat };
}

/**
 * Full-Body Cardiovascular Circulation Simulator:
 * Shows glowing RED (oxygenated) & BLUE (deoxygenated) blood flowing from the beating
 * 4-chamber heart to the Brain/Head, Lungs, Both Arms/Hands, Abdominal Organs, and Both Legs/Feet!
 * Every major vessel & chamber carries a clickable 3D label explaining its clinical function.
 */
export function buildBloodFlowLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'BloodFlowLabRoot';

  const state = {
    bpm: 72,
    cutaway: false,
    playing: true,
    phase: 0,
  };

  // === TRANSLUCENT FULL-BODY HUMAN SILHOUETTE REFERENCE ===
  const silMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.4,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const silGroup = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), silMat);
  head.scale.set(0.9, 1.08, 0.96);
  head.position.set(0, 1.72, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 10, 18), silMat);
  torso.scale.set(1.0, 1.0, 0.56);
  torso.position.set(0, 0.72, 0);
  silGroup.add(head, torso);

  [-1, 1].forEach((s) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 1.02, 8, 14), silMat);
    arm.position.set(s * 0.52, 0.62, 0);
    arm.rotation.z = s * 0.16;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 1.35, 8, 14), silMat);
    leg.position.set(s * 0.2, -0.68, 0);
    silGroup.add(arm, leg);
  });
  root.add(silGroup);

  // === BEATING 4-CHAMBER HEART (CENTER THORAX) ===
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0.03, 1.02, 0.06);
  root.add(heartGroup);

  const chamberMats = [];
  const makeCMat = (col) => {
    const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, transparent: true, opacity: 0.92 });
    chamberMats.push(m);
    return m;
  };
  const ra = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 16), makeCMat(0x2563eb));
  ra.position.set(-0.085, 0.07, 0.02);
  const rv = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 18), makeCMat(0x1d4ed8));
  rv.rotation.set(Math.PI, 0, -0.2);
  rv.position.set(-0.045, -0.06, 0.03);
  const la = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 16), makeCMat(0xdc2626));
  la.position.set(0.075, 0.08, -0.02);
  const lv = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.23, 18), makeCMat(0xb91c1c));
  lv.rotation.set(Math.PI, 0, -0.3);
  lv.position.set(0.065, -0.065, 0.0);
  heartGroup.add(ra, rv, la, lv);

  // Translucent Lungs on either side of Heart (Pulmonary oxygenation beds)
  const lungMat = new THREE.MeshPhysicalMaterial({ color: 0xf472b6, roughness: 0.5, transparent: true, opacity: 0.22, depthWrite: false });
  [-0.24, 0.24].forEach((x) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), lungMat);
    l.scale.set(0.82, 1.35, 0.72);
    l.position.set(x, 1.08, -0.03);
    root.add(l);
  });

  // === FULL-BODY ARTERIES (RED) & VEINS (BLUE) ===
  const particles = [];
  const rbcGeo = new THREE.SphereGeometry(0.024, 8, 8);
  const redDot = new THREE.MeshBasicMaterial({ color: 0xff3b4e });
  const blueDot = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const addCircuit = (pts, radius, isRed, count, speed = 0.28) => {
    const v = makeVessel(pts, radius, isRed ? 0xe11d48 : 0x2563eb, 0.52);
    root.add(v.mesh);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(rbcGeo, isRed ? redDot : blueDot);
      root.add(m);
      particles.push({ mesh: m, curve: v.curve, t: i / count, speed });
    }
    return v;
  };

  // 1. Pulmonary Circuit (Heart <-> Left & Right Lungs)
  addCircuit([[-0.01, 1.07, 0.08], [-0.05, 1.18, 0.06], [-0.24, 1.12, 0.0]], 0.024, false, 10, 0.45);
  addCircuit([[-0.01, 1.07, 0.08], [0.06, 1.18, 0.06], [0.24, 1.12, 0.0]], 0.024, false, 10, 0.45);
  addCircuit([[-0.24, 1.04, -0.04], [-0.08, 1.06, -0.02], [0.08, 1.08, 0.02]], 0.022, true, 10, 0.45);
  addCircuit([[0.24, 1.04, -0.04], [0.16, 1.07, 0.0], [0.09, 1.08, 0.02]], 0.022, true, 10, 0.45);

  // 2. Head & Brain (Carotid Arteries UP -> Jugular Veins DOWN)
  [-1, 1].forEach((s) => {
    addCircuit([[0.03, 1.2, 0.03], [s * 0.055, 1.42, 0.02], [s * 0.065, 1.72, 0.01]], 0.016, true, 12, 0.36);
    addCircuit([[s * 0.09, 1.72, 0.0], [s * 0.085, 1.42, 0.01], [-0.04, 1.16, 0.04]], 0.016, false, 12, 0.32);
  });

  // 3. Both Arms & Hands (Subclavian -> Brachial -> Radial/Ulnar Arteries & Veins!)
  [-1, 1].forEach((s) => {
    addCircuit(
      [
        [0.03, 1.2, 0.02],
        [s * 0.25, 1.24, 0.02],
        [s * 0.44, 1.08, 0.02],
        [s * 0.52, 0.62, 0.03],
        [s * 0.62, 0.14, 0.04],
      ],
      0.017,
      true,
      18,
      0.28
    );
    addCircuit(
      [
        [s * 0.65, 0.14, 0.0],
        [s * 0.56, 0.62, -0.01],
        [s * 0.47, 1.08, -0.01],
        [s * 0.26, 1.2, 0.01],
        [-0.04, 1.14, 0.04],
      ],
      0.017,
      false,
      18,
      0.25
    );
  });

  // 4. Descending Aorta & Inferior Vena Cava (Trunk + Renal/Abdominal)
  addCircuit([[0.03, 1.14, 0.05], [0.04, 1.24, 0.02], [0.06, 0.96, -0.03], [0.03, 0.48, -0.02], [0.02, 0.18, -0.01]], 0.032, true, 24, 0.32);
  addCircuit([[-0.03, 0.18, -0.01], [-0.04, 0.52, -0.01], [-0.05, 0.96, 0.02], [-0.04, 1.08, 0.05]], 0.032, false, 24, 0.28);

  // 5. Both Legs & Feet (Iliac -> Femoral -> Popliteal -> Tibial Arteries & Veins!)
  [-1, 1].forEach((s) => {
    addCircuit(
      [
        [0.02, 0.18, -0.01],
        [s * 0.15, 0.04, 0.03],
        [s * 0.18, -0.45, 0.03],
        [s * 0.19, -0.82, -0.01],
        [s * 0.19, -1.35, 0.03],
      ],
      0.02,
      true,
      24,
      0.22
    );
    addCircuit(
      [
        [s * 0.23, -1.35, 0.0],
        [s * 0.23, -0.82, -0.03],
        [s * 0.23, -0.45, 0.01],
        [s * 0.18, 0.04, 0.01],
        [-0.03, 0.18, -0.01],
      ],
      0.02,
      false,
      24,
      0.20
    );
  });

  // === CLICKABLE 3D LABELS ACROSS THE ENTIRE BODY ===
  const vesselLabels = [
    { name: 'Carotid & Jugular (Brain)', pos: [0.1, 1.62, 0.05], color: '#dc2626', fn: 'Internal Carotid Arteries deliver 15–20% of cardiac output to the brain; Internal Jugular Veins drain venous blood back to the SVC.' },
    { name: 'Pulmonary Circuit (Lungs)', pos: [-0.32, 1.15, 0.06], color: '#ec4899', fn: 'Pulmonary Arteries carry deoxygenated (blue) blood from RV to lungs for O₂ pickup; Pulmonary Veins return bright red oxygenated blood to LA.' },
    { name: '4-Chamber Heart & Aorta', pos: [0.06, 1.02, 0.18], color: '#ef4444', fn: 'Dual muscular pump (~5 L/min at rest). Left ventricle ejects oxygenated blood into the Aortic Arch at ~120/80 mmHg.' },
    { name: 'Brachial & Radial (Arm/Hand)', pos: [0.6, 0.58, 0.08], color: '#dc2626', fn: 'Subclavian → Axillary → Brachial Artery (blood pressure cuff site!) → Radial Artery (wrist pulse check!) supplying upper limb & hand.' },
    { name: 'Abdominal Aorta & IVC', pos: [0.0, 0.56, 0.08], color: '#2563eb', fn: 'Supplies liver, GI tract (Celiac, SMA, IMA), and kidneys (Renal arteries); IVC returns venous blood from lower body to Right Atrium.' },
    { name: 'Femoral & Tibial (Leg/Foot)', pos: [0.26, -0.58, 0.08], color: '#dc2626', fn: 'External Iliac → Femoral Artery (groin pulse & catheterization site) → Popliteal → Anterior/Posterior Tibial & Dorsalis Pedis (foot pulse!).' },
    { name: 'Deep Leg Veins (Muscle Pump)', pos: [-0.28, -0.92, 0.06], color: '#2563eb', fn: 'One-way venous valves + calf muscle contraction pump blood upward against gravity. Clots here cause Deep Vein Thrombosis (DVT).' },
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
      chamberMats.forEach((m) => {
        m.opacity = state.cutaway ? 0.35 : 0.92;
        m.depthWrite = !state.cutaway;
      });
    }
  };

  const update = (_time, dt) => {
    if (!state.playing) return;
    const freq = state.bpm / 60;
    state.phase = (state.phase + dt * freq) % 1.0;

    const aBeat = Math.exp(-Math.pow((state.phase - 0.12) / 0.06, 2));
    const vBeat = Math.exp(-Math.pow((state.phase - 0.32) / 0.09, 2));

    ra.scale.setScalar(1 - aBeat * 0.14);
    la.scale.setScalar(1 - aBeat * 0.14);
    rv.scale.setScalar(1 - vBeat * 0.16);
    lv.scale.setScalar(1 - vBeat * 0.16);

    const surge = 0.65 + vBeat * 1.25;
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
    defaultCamera: { pos: [0.15, 0.22, 4.35], target: [0, 0.18, 0] },
    heartCamera: { pos: [0.12, 1.05, 1.05], target: [0.02, 1.02, 0.04] },
  };
}
