import * as THREE from 'three';
import { makePinLabel } from '../labels.js';

export function buildChemicalLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'ChemicalLabRoot';

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  const state = {
    subMode: 'gas_exchange', // 'gas_exchange' | 'muscle_atp'
    rate: 1.0,
    playing: true,
    impulseTimer: 0, // > 0 when nerve impulse is firing
    autoCycle: true,
    cycleClock: 0,
  };

  // =========================================================================
  // SUB-MODE 1: ALVEOLAR GAS EXCHANGE (O2 & CO2 Diffusion + Hemoglobin)
  // =========================================================================
  const gasGroup = new THREE.Group();
  root.add(gasGroup);

  // Translucent 3D Alveolus Air Sac (Upper Sphere Cluster)
  const alvMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4a8bc,
    roughness: 0.35,
    metalness: 0.02,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const alveolus = new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 24), alvMat);
  alveolus.position.set(0, 0.56, 0);
  alveolus.userData.anatomyLabel = 'Alveolus (Type I & Type II Pneumocytes)';
  gasGroup.add(alveolus);

  // Thin Respiratory Membrane highlight ring where diffusion happens!
  const membraneRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.024, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 })
  );
  membraneRing.rotation.x = Math.PI / 2;
  membraneRing.position.set(0, -0.35, 0.1);
  membraneRing.userData.anatomyLabel = 'Respiratory Membrane (0.5 μm Gas-Exchange Barrier)';
  gasGroup.add(membraneRing);

  // Pulmonary Capillary curving right underneath the Alveolus
  const capCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.1, -0.78, 0.1),
    new THREE.Vector3(-1.1, -0.58, 0.14),
    new THREE.Vector3(0.0, -0.46, 0.14),
    new THREE.Vector3(1.1, -0.58, 0.14),
    new THREE.Vector3(2.1, -0.78, 0.1),
  ]);
  const capWall = new THREE.Mesh(
    new THREE.TubeGeometry(capCurve, 48, 0.28, 20, false),
    new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  capWall.userData.anatomyLabel = 'Pulmonary Capillary Endothelium';
  gasGroup.add(capWall);

  // Red Blood Cells flowing left -> right (Deoxygenated Venous Blue-Purple -> Oxygenated Bright Red!)
  const rbcs = [];
  const rbcGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.055, 18);
  const venousCol = new THREE.Color(0x4c4fa8);
  const arterialCol = new THREE.Color(0xef233c);

  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: venousCol.clone(),
      emissive: 0x1a0818,
      roughness: 0.32,
    });
    const rbc = new THREE.Mesh(rbcGeo, mat);
    rbc.userData.anatomyLabel = 'Red Blood Cell (Erythrocyte — Hemoglobin O₂ Carrier)';
    gasGroup.add(rbc);
    rbcs.push({ mesh: rbc, mat, t: i / 12 });
  }

  // O2 Molecules (Cyan glowing pairs diffusing DOWN from Alveolus -> Capillary)
  const o2Particles = [];
  const o2Mat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const o2Geo = new THREE.SphereGeometry(0.046, 10, 8);
  for (let i = 0; i < 26; i++) {
    const pair = new THREE.Group();
    pair.userData.anatomyLabel = 'O₂ Oxygen Molecule (Diffusing into Hemoglobin)';
    const a = new THREE.Mesh(o2Geo, o2Mat);
    const b = new THREE.Mesh(o2Geo, o2Mat);
    a.position.x = -0.036;
    b.position.x = 0.036;
    pair.add(a, b);
    gasGroup.add(pair);
    o2Particles.push({
      mesh: pair,
      phase: Math.random(),
      xBase: (Math.random() - 0.5) * 1.15,
      zBase: (Math.random() - 0.5) * 0.45,
      speed: 0.22 + Math.random() * 0.14,
    });
  }

  // CO2 Molecules (Amber-Gold diffusing UP from Capillary -> Alveolus to be exhaled!)
  const co2Particles = [];
  const co2Mat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const co2Geo = new THREE.SphereGeometry(0.05, 10, 8);
  for (let i = 0; i < 20; i++) {
    const mol = new THREE.Mesh(co2Geo, co2Mat);
    mol.userData.anatomyLabel = 'CO₂ Carbon Dioxide Molecule (Diffusing Out to Be Exhaled)';
    gasGroup.add(mol);
    co2Particles.push({
      mesh: mol,
      phase: Math.random(),
      xBase: (Math.random() - 0.5) * 1.1,
      zBase: (Math.random() - 0.5) * 0.4,
      speed: 0.2 + Math.random() * 0.14,
    });
  }

  addPin(gasGroup, 'Alveolus (Type I & II Pneumocytes)', [0.0, 1.48, 0.12], '#ec4899', 'Air sac coated in DPPC Surfactant (reduces surface tension to prevent alveolar collapse / neonatal RDS!).');
  addPin(gasGroup, 'Respiratory Membrane (0.5 μm)', [0.82, -0.26, 0.16], '#0284c7', 'Ultra-thin diffusion barrier: Alveolar epithelium + fused Basement Membrane + Capillary endothelium (Fick\'s Law!).');
  addPin(gasGroup, 'Pulmonary Capillary & Hemoglobin (Hb)', [-1.25, -0.78, 0.18], '#dc2626', 'Venous Hb picks up 4 O₂ molecules (turning bright crimson) while Carbonic Anhydrase converts HCO₃⁻ → CO₂ for exhalation!');

  // =========================================================================
  // SUB-MODE 2: NEUROMUSCULAR JUNCTION & SLIDING FILAMENT (Ca2+ + ATP!)
  // =========================================================================
  const atpGroup = new THREE.Group();
  atpGroup.visible = false;
  root.add(atpGroup);

  // Motor Neuron Axon Terminal (Top)
  const neuronMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x3f2e04,
    roughness: 0.35,
  });
  const axonStem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.72, 16), neuronMat);
  axonStem.position.set(0, 1.38, 0);
  axonStem.userData.anatomyLabel = 'Motor Neuron Axon (Delivers Action Potential to Muscle)';
  const axonBulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), neuronMat);
  axonBulb.scale.set(1.25, 0.68, 0.9);
  axonBulb.position.set(0, 0.98, 0);
  axonBulb.userData.anatomyLabel = 'Neuromuscular Junction Terminal (Releases Acetylcholine ACh)';
  atpGroup.add(axonStem, axonBulb);

  // Action Potential Spark traveling down the axon
  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 })
  );
  spark.position.set(0, 1.7, 0);
  spark.userData.anatomyLabel = 'Action Potential Nerve Impulse (Electrical Depolarization Wave)';
  atpGroup.add(spark);

  // Sarcomere: Left & Right Z-Discs (pull inward during contraction!)
  const zDiscMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.35 });
  const zLeft = new THREE.Group();
  const zRight = new THREE.Group();
  const zLeftBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.58), zDiscMat);
  const zRightBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 0.58), zDiscMat);
  zLeftBar.userData.anatomyLabel = 'Sarcomere Z-Disc (Anchors Actin Thin Filaments & Shortens Muscle)';
  zRightBar.userData.anatomyLabel = 'Sarcomere Z-Disc (Anchors Actin Thin Filaments & Shortens Muscle)';
  zLeft.add(zLeftBar);
  zRight.add(zRightBar);
  zLeft.position.set(-1.55, -0.35, 0);
  zRight.position.set(1.55, -0.35, 0);
  atpGroup.add(zLeft, zRight);

  // Actin Thin Filaments (Blue-Cyan strands anchored to Z-discs!)
  const actinMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
  [-0.42, 0.0, 0.42].forEach((yOff) => {
    const aL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.15, 10), actinMat);
    aL.rotation.z = Math.PI / 2;
    aL.position.set(0.58, yOff, 0);
    aL.userData.anatomyLabel = 'Actin Thin Filament (Troponin-Tropomyosin Binding Track)';
    zLeft.add(aL);

    const aR = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.15, 10), actinMat);
    aR.rotation.z = Math.PI / 2;
    aR.position.set(-0.58, yOff, 0);
    aR.userData.anatomyLabel = 'Actin Thin Filament (Troponin-Tropomyosin Binding Track)';
    zRight.add(aR);
  });

  // Myosin Thick Filaments (Central Crimson Rods + Swinging Cross-Bridge Heads!)
  const myosinMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x3b0512, roughness: 0.35 });
  const myosinHeads = [];
  [-0.21, 0.21].forEach((yOff) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 1.56, 12), myosinMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, -0.35 + yOff, 0);
    rod.userData.anatomyLabel = 'Myosin Thick Filament (ATP-Powered Molecular Motor)';
    atpGroup.add(rod);

    for (let x = -0.62; x <= 0.62; x += 0.24) {
      if (Math.abs(x) < 0.1) continue;
      [-1, 1].forEach((dirY) => {
        const pivot = new THREE.Group();
        pivot.position.set(x, -0.35 + yOff, 0);
        const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.11, 6, 8), myosinMat);
        head.position.set(0, dirY * 0.08, 0);
        head.userData.anatomyLabel = 'Myosin Cross-Bridge Head (Hydrolyzes ATP to Pull Actin)';
        pivot.add(head);
        atpGroup.add(pivot);
        myosinHeads.push({ pivot, sideX: Math.sign(x), dirY });
      });
    }
  });

  // Ca2+ Ions (Glowing Green spheres flooding from synaptic cleft -> Actin binding sites!)
  const caIons = [];
  const caMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
  const caGeo = new THREE.SphereGeometry(0.048, 10, 8);
  for (let i = 0; i < 24; i++) {
    const ion = new THREE.Mesh(caGeo, caMat);
    ion.userData.anatomyLabel = 'Ca²⁺ Calcium Ion (Unlocks Troponin-Tropomyosin on Actin)';
    atpGroup.add(ion);
    caIons.push({
      mesh: ion,
      homeX: (Math.random() - 0.5) * 1.4,
      targetX: (Math.random() - 0.5) * 1.9,
      targetY: -0.78 + Math.random() * 0.85,
      z: (Math.random() - 0.5) * 0.45,
    });
  }

  // ATP Energy Sparks (Bright Gold glowing bursts on Myosin heads!)
  const atpSparks = [];
  const atpMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const atpGeo = new THREE.OctahedronGeometry(0.055);
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Mesh(atpGeo, atpMat);
    sp.userData.anatomyLabel = 'ATP Energy Molecule (Powers Myosin Cross-Bridge Cycling)';
    atpGroup.add(sp);
    atpSparks.push({
      mesh: sp,
      x: (Math.random() - 0.5) * 1.3,
      y: -0.56 + (i % 2) * 0.42,
      z: 0.12 + (Math.random() - 0.5) * 0.2,
    });
  }

  addPin(atpGroup, 'Motor Neuron Terminal (ACh Release)', [0.42, 1.38, 0.14], '#eab308', 'Action potential opens presynaptic Ca²⁺ channels → releases Acetylcholine across the Neuromuscular Junction (blocked in Myasthenia Gravis!).');
  addPin(atpGroup, 'Z-Discs & Thin Actin Filaments', [-1.52, 0.44, 0.18], '#0284c7', 'Ca²⁺ binds Troponin C → shifts Tropomyosin off Actin binding sites so Myosin heads pull Z-discs inward!');
  addPin(atpGroup, 'Myosin Thick Filament & ATP Power Stroke', [0.0, -0.96, 0.18], '#dc2626', 'Myosin ATPase hydrolyzes ATP → ADP + Pi to cock & pull Actin; fresh ATP is required to DETACH (no ATP after death = Rigor Mortis!).');

  const triggerImpulse = () => {
    state.impulseTimer = 0.001; // starts a 4.2s full contraction chemistry cycle
  };

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      gasGroup.visible = state.subMode === 'gas_exchange';
      atpGroup.visible = state.subMode === 'muscle_atp';
    }
    if (typeof params.rate === 'number') state.rate = params.rate;
    if (typeof params.playing === 'boolean') state.playing = params.playing;
    if (typeof params.autoCycle === 'boolean') state.autoCycle = params.autoCycle;
    if (params.triggerImpulse) triggerImpulse();
  };

  let currentChemStep = 'Diffusion Ready';

  const update = (time, dt) => {
    if (!state.playing) return;
    const stepDt = dt * state.rate;

    if (state.subMode === 'gas_exchange') {
      // Gentle alveolus inflation/deflation
      const breath = (Math.sin(time * 1.5 * state.rate) + 1) * 0.5;
      alveolus.scale.setScalar(1 + breath * 0.08);

      // RBCs flow left -> right, dynamically oxygenating at x ~ 0!
      for (let i = 0; i < rbcs.length; i++) {
        const r = rbcs[i];
        r.t = (r.t + stepDt * 0.13) % 1.0;
        capCurve.getPointAt(r.t, r.mesh.position);
        const tangent = capCurve.getTangentAt(r.t);
        r.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
        r.mesh.rotateX(Math.PI / 2);

        // Smooth color transition from venous purple-blue -> arterial bright crimson
        const oxy = THREE.MathUtils.smoothstep(r.t, 0.25, 0.72);
        r.mat.color.copy(venousCol).lerp(arterialCol, oxy);
      }

      // O2 diffuses down into capillary
      for (let i = 0; i < o2Particles.length; i++) {
        const p = o2Particles[i];
        p.phase = (p.phase + stepDt * p.speed) % 1.0;
        const y = THREE.MathUtils.lerp(0.95, -0.58, p.phase);
        const x = p.xBase + Math.sin(time * 2 + i) * 0.08 + p.phase * 0.35;
        p.mesh.position.set(x, y, p.zBase);
        p.mesh.rotation.z = time * 2 + i;
      }

      // CO2 diffuses up from capillary into alveolus
      for (let i = 0; i < co2Particles.length; i++) {
        const p = co2Particles[i];
        p.phase = (p.phase + stepDt * p.speed) % 1.0;
        const y = THREE.MathUtils.lerp(-0.56, 1.02, p.phase);
        const x = p.xBase - 0.15 + Math.cos(time * 1.8 + i) * 0.08;
        p.mesh.position.set(x, y, p.zBase);
      }

      currentChemStep = 'Hb + 4 O₂ ⇌ Hb(O₂)₄  |  CO₂ Exhaled';
    } else {
      // Auto-trigger nerve impulse every 4.5s if enabled
      if (state.autoCycle && state.impulseTimer === 0) {
        state.cycleClock += stepDt;
        if (state.cycleClock > 0.6) {
          state.cycleClock = 0;
          triggerImpulse();
        }
      }

      let tNorm = 0;
      if (state.impulseTimer > 0) {
        state.impulseTimer += stepDt;
        tNorm = state.impulseTimer / 4.2; // 0..1 over 4.2s
        if (tNorm >= 1.0) {
          state.impulseTimer = 0;
          tNorm = 0;
        }
      }

      // Phase 1 (0.00–0.22): Action Potential spark travels down motor neuron
      const sparkVis = tNorm > 0 && tNorm < 0.25;
      spark.visible = sparkVis;
      if (sparkVis) {
        const p = tNorm / 0.25;
        spark.position.y = THREE.MathUtils.lerp(1.75, 0.92, p);
        neuronMat.emissive.setRGB(0.2 + p * 0.5, 0.18 + p * 0.4, 0.02);
      } else {
        neuronMat.emissive.setRGB(0.18, 0.13, 0.02);
      }

      // Phase 2 (0.20–0.65): Ca2+ floods onto Actin
      const caFlood =
        tNorm < 0.2 ? 0 : tNorm < 0.42 ? (tNorm - 0.2) / 0.22 : tNorm < 0.72 ? 1 : Math.max(0, 1 - (tNorm - 0.72) / 0.25);

      caIons.forEach((ion, idx) => {
        const x = THREE.MathUtils.lerp(ion.homeX * 0.35, ion.targetX, caFlood);
        const y = THREE.MathUtils.lerp(0.74, ion.targetY, caFlood) + Math.sin(time * 4 + idx) * 0.02;
        ion.mesh.position.set(x, y, ion.z);
        ion.mesh.visible = tNorm > 0.15;
      });

      // Phase 3 (0.35–0.75): ATP powers Myosin cross-bridges -> Z-discs slide inward!
      const contract =
        tNorm < 0.35
          ? 0
          : tNorm < 0.58
          ? (tNorm - 0.35) / 0.23
          : tNorm < 0.76
          ? 1
          : Math.max(0, 1 - (tNorm - 0.76) / 0.24);

      const zOffset = THREE.MathUtils.lerp(1.55, 1.08, contract);
      zLeft.position.x = -zOffset;
      zRight.position.x = zOffset;

      myosinHeads.forEach((h) => {
        h.pivot.rotation.z = -h.sideX * h.dirY * (0.25 + contract * 0.58);
      });

      atpSparks.forEach((sp, i) => {
        const active = tNorm > 0.34 && tNorm < 0.78;
        sp.mesh.visible = active;
        if (active) {
          sp.mesh.position.set(sp.x, sp.y + Math.sin(time * 8 + i) * 0.04, sp.z);
          sp.mesh.rotation.y = time * 4 + i;
          sp.mesh.scale.setScalar(0.8 + Math.sin(time * 10 + i) * 0.35);
        }
      });

      if (tNorm === 0) currentChemStep = 'Resting Sarcomere — Ready for Nerve Impulse';
      else if (tNorm < 0.22) currentChemStep = '1. Action Potential arrives → ACh released';
      else if (tNorm < 0.38) currentChemStep = '2. Ca²⁺ ions flood in & expose Actin sites';
      else if (tNorm < 0.74) currentChemStep = '3. ATP → ADP + Pi powers Myosin power stroke!';
      else currentChemStep = '4. Ca²⁺ pumped back → Muscle relaxes';
    }
  };

  const getTelemetry = () => ({
    subMode: state.subMode,
    stepLabel: currentChemStep,
  });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0, 0.2, 4.15], target: [0, 0.05, 0] },
  };
}
