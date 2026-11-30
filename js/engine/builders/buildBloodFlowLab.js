import * as THREE from 'three';

function makeVessel(points, radius, color, opacity = 0.72) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 44, radius, 14, false);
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

export function buildBloodFlowLab() {
  const root = new THREE.Group();
  root.name = 'BloodFlowLabRoot';

  const state = {
    bpm: 72,
    cutaway: false,
    playing: true,
    phase: 0,
  };

  // === CENTRAL 4-CHAMBER SCULPTED HEART ===
  const heartGroup = new THREE.Group();
  root.add(heartGroup);

  const chamberMats = [];
  const makeChamberMat = (color) => {
    const m = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.3,
      metalness: 0.08,
      transparent: true,
      opacity: 0.92,
    });
    chamberMats.push(m);
    return m;
  };

  // Right Atrium (receives blue deoxygenated blood from SVC/IVC)
  const raMat = makeChamberMat(0x3a64b8);
  const ra = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), raMat);
  ra.scale.set(0.95, 1.05, 0.9);
  ra.position.set(-0.26, 0.22, 0.05);

  // Right Ventricle (pumps blue blood up Pulmonary Artery to Lungs)
  const rvMat = makeChamberMat(0x2e58ad);
  const rv = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 24), rvMat);
  rv.rotation.set(Math.PI, 0, -0.22);
  rv.position.set(-0.14, -0.18, 0.1);

  // Left Atrium (receives bright red oxygenated blood from Lungs)
  const laMat = makeChamberMat(0xd63649);
  const la = new THREE.Mesh(new THREE.SphereGeometry(0.23, 24, 20), laMat);
  la.scale.set(0.95, 0.95, 0.9);
  la.position.set(0.22, 0.25, -0.05);

  // Left Ventricle (thick muscular wall, pumps red blood out Aorta to Body)
  const lvMat = makeChamberMat(0xc42134);
  const lv = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.68, 24), lvMat);
  lv.rotation.set(Math.PI, 0, -0.34);
  lv.position.set(0.18, -0.2, 0.02);

  // Septum divider visible in cutaway mode
  const septum = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.72, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x993040, roughness: 0.45 })
  );
  septum.position.set(0.0, -0.04, 0.02);
  septum.rotation.z = -0.18;

  // 4 glowing Heart Valve rings (Tricuspid, Pulmonary, Mitral, Aortic)
  const valveMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x713f12,
    roughness: 0.3,
  });
  const valvePositions = [
    [-0.2, 0.04, 0.08], // Tricuspid
    [-0.1, 0.16, 0.16], // Pulmonary
    [0.19, 0.05, 0.0], // Mitral
    [0.06, 0.2, 0.08], // Aortic
  ];
  const valves = valvePositions.map(([x, y, z]) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 10, 20), valveMat);
    ring.position.set(x, y, z);
    ring.rotation.x = Math.PI / 2;
    heartGroup.add(ring);
    return ring;
  });

  heartGroup.add(ra, rv, la, lv, septum);

  // === PULMONARY CIRCUIT (TOP: Lungs Capillary Beds) ===
  const lungBedMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4a3b5,
    roughness: 0.5,
    transparent: true,
    opacity: 0.36,
  });
  [-1, 1].forEach((side) => {
    const lung = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), lungBedMat);
    lung.scale.set(0.95, 0.72, 0.58);
    lung.position.set(side * 1.15, 1.05, -0.05);
    root.add(lung);
  });

  // === SYSTEMIC CIRCUIT (BOTTOM: Body Organs / Tissues Capillary Bed) ===
  const bodyBed = new THREE.Mesh(
    new THREE.RoundedBoxGeometry
      ? new THREE.BoxGeometry(1.7, 0.32, 0.5)
      : new THREE.CylinderGeometry(0.75, 0.75, 0.24, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x8b5cf6,
      roughness: 0.45,
      transparent: true,
      opacity: 0.22,
    })
  );
  bodyBed.position.set(0, -1.25, 0);
  root.add(bodyBed);

  // === VESSEL PATHS (Color-coded: Blue = Deoxygenated, Red = Oxygenated) ===
  // 1. Pulmonary Arteries (RV -> Right & Left Lungs: BLUE)
  const pulmArtR = makeVessel(
    [
      [-0.1, 0.16, 0.16],
      [-0.08, 0.62, 0.14],
      [-0.55, 0.96, 0.08],
      [-1.12, 1.05, 0.0],
    ],
    0.052,
    0x3b82f6,
    0.58
  );
  const pulmArtL = makeVessel(
    [
      [-0.1, 0.16, 0.16],
      [-0.02, 0.64, 0.12],
      [0.52, 0.96, 0.06],
      [1.12, 1.05, 0.0],
    ],
    0.052,
    0x3b82f6,
    0.58
  );

  // 2. Pulmonary Veins (Lungs -> LA: RED - freshly oxygenated!)
  const pulmVeinR = makeVessel(
    [
      [-1.12, 1.02, -0.08],
      [-0.68, 0.66, -0.18],
      [-0.12, 0.42, -0.18],
      [0.2, 0.28, -0.08],
    ],
    0.048,
    0xef4444,
    0.6
  );
  const pulmVeinL = makeVessel(
    [
      [1.12, 1.02, -0.06],
      [0.78, 0.68, -0.12],
      [0.44, 0.4, -0.1],
      [0.24, 0.26, -0.06],
    ],
    0.048,
    0xef4444,
    0.6
  );

  // 3. Aorta & Systemic Arteries (LV -> Aortic Arch -> Body Tissues: RED)
  const aortaSys = makeVessel(
    [
      [0.06, 0.2, 0.06],
      [0.05, 0.56, 0.02],
      [0.36, 0.64, -0.04],
      [0.82, 0.15, -0.04],
      [0.95, -0.68, 0.0],
      [0.58, -1.22, 0.04],
      [0.0, -1.26, 0.05],
    ],
    0.066,
    0xef4444,
    0.62
  );

  // 4. Systemic Veins / Inferior Vena Cava (Body Tissues -> RA: BLUE)
  const ivcSys = makeVessel(
    [
      [0.0, -1.26, 0.05],
      [-0.62, -1.22, 0.04],
      [-0.95, -0.66, 0.02],
      [-0.82, 0.02, 0.04],
      [-0.48, 0.22, 0.06],
      [-0.26, 0.22, 0.05],
    ],
    0.064,
    0x3b82f6,
    0.6
  );

  root.add(
    pulmArtR.mesh,
    pulmArtL.mesh,
    pulmVeinR.mesh,
    pulmVeinL.mesh,
    aortaSys.mesh,
    ivcSys.mesh
  );

  // === ANIMATED BLOOD CELL PARTICLES (210 glowing RBC spheres) ===
  const particles = [];
  const rbcGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff4d5e });
  const blueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const spawnStream = (curve, count, isOxygenated, speedScale = 1.0) => {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(rbcGeo, isOxygenated ? redMat : blueMat);
      m.scale.set(1.2, 0.65, 1.2); // biconcave-like disc proportion
      root.add(m);
      particles.push({
        mesh: m,
        curve,
        t: i / count,
        speed: 0.26 * speedScale,
      });
    }
  };

  spawnStream(pulmArtR.curve, 24, false, 1.05);
  spawnStream(pulmArtL.curve, 24, false, 1.05);
  spawnStream(pulmVeinR.curve, 24, true, 1.05);
  spawnStream(pulmVeinL.curve, 24, true, 1.05);
  spawnStream(aortaSys.curve, 52, true, 0.85);
  spawnStream(ivcSys.curve, 52, false, 0.85);

  // Heart internal flow streams (RA->RV blue, LA->LV red)
  const rightChamberCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 0.22, 0.05),
    new THREE.Vector3(-0.2, 0.04, 0.08),
    new THREE.Vector3(-0.14, -0.22, 0.1),
    new THREE.Vector3(-0.1, 0.16, 0.16),
  ]);
  const leftChamberCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 0.25, -0.05),
    new THREE.Vector3(0.19, 0.05, 0.0),
    new THREE.Vector3(0.18, -0.22, 0.02),
    new THREE.Vector3(0.06, 0.2, 0.06),
  ]);
  spawnStream(rightChamberCurve, 10, false, 1.35);
  spawnStream(leftChamberCurve, 10, true, 1.35);

  const setParams = (params) => {
    if (typeof params.bpm === 'number') state.bpm = params.bpm;
    if (typeof params.playing === 'boolean') state.playing = params.playing;
    if (typeof params.cutaway === 'boolean') {
      state.cutaway = params.cutaway;
      chamberMats.forEach((m) => {
        m.opacity = state.cutaway ? 0.34 : 0.92;
        m.depthWrite = !state.cutaway;
      });
    }
  };

  const update = (_time, dt) => {
    if (!state.playing) return;
    const freq = state.bpm / 60;
    state.phase = (state.phase + dt * freq) % 1.0;

    // Realistic dual-phase cardiac cycle:
    // 0.00–0.20 Atrial Systole ("lub" prep)
    // 0.20–0.48 Ventricular Systole (ejects blood into Aorta & Pulmonary Artery)
    // 0.48–1.00 Diastole (relaxation & filling)
    const atrialBeat = Math.exp(-Math.pow((state.phase - 0.12) / 0.06, 2));
    const ventBeat = Math.exp(-Math.pow((state.phase - 0.32) / 0.09, 2));

    const aScale = 1.0 - atrialBeat * 0.14;
    const vScale = 1.0 - ventBeat * 0.16;

    ra.scale.set(0.95 * aScale, 1.05 * aScale, 0.9 * aScale);
    la.scale.set(0.95 * aScale, 0.95 * aScale, 0.9 * aScale);
    rv.scale.set(vScale, 1 + ventBeat * 0.06, vScale);
    lv.scale.set(vScale, 1 + ventBeat * 0.07, vScale);

    // Subtle valve pulse
    valves.forEach((v, idx) => {
      const isAV = idx === 0 || idx === 2;
      const open = isAV ? 1.0 + atrialBeat * 0.18 : 1.0 + ventBeat * 0.22;
      v.scale.set(open, open, 1);
    });

    // Pulsatile blood cell surge synced with ventricular ejection!
    const surge = 0.65 + ventBeat * 1.35;
    const speedFactor = (state.bpm / 72) * surge;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.t = (p.t + p.speed * dt * speedFactor) % 1.0;
      p.curve.getPointAt(p.t, p.mesh.position);
    }
  };

  const getTelemetry = () => {
    const strokeVol = 70; // mL
    const cardiacOutput = ((state.bpm * strokeVol) / 1000).toFixed(1);
    let cyclePhase = 'Diastole (Filling)';
    if (state.phase < 0.2) cyclePhase = 'Atrial Systole';
    else if (state.phase < 0.48) cyclePhase = 'Ventricular Systole (Ejecting)';
    return {
      bpm: state.bpm,
      cardiacOutput: `${cardiacOutput} L/min`,
      cyclePhase,
    };
  };

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0, 0.12, 3.85], target: [0, 0.0, 0] },
  };
}
