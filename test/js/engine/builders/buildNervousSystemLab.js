import * as THREE from 'three';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

function cleanBrainLabel(raw) {
  if (!raw) return 'Brain Region';
  return raw
    .replace(/^(Allen_|VH_[MF]_|NIH_)/i, '')
    .replace(/_\d+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/**
 * REAL 3D Nervous System, Allen Brain Atlas & Neurophysiology Lab (3 Interactive Modules!):
 *  1) 'brain_3d'       — Real Allen Institute 3D Human Brain (141 CT/MRI regions + 1-click Glass Cortex to inspect deep Limbic/Thalamus/Hippocampus/Brainstem!)
 *  2) 'cns_pns'        — Real Allen Brain + Real NIH CT Spinal Cord + Real NIH Glass Body + Brachial/Sciatic/Cranial Nerve Plexuses with live Motor (Efferent) & Sensory (Afferent) impulses!
 *  3) 'neuron_synapse' — Interactive 3D Myelinated Motor Neuron & Synaptic Cleft (Saltatory Conduction + Multiple Sclerosis Demyelination comparison!)
 */
export function buildNervousSystemLab(onLabelSelect = null) {
  const root = new THREE.Group();
  root.name = 'NervousSystemLabRoot';

  const state = {
    subMode: 'brain_3d', // 'brain_3d' | 'cns_pns' | 'neuron_synapse'
    glassCortex: false,
    demyelinated: false,
    playing: true,
    loadedBrain: false,
    loadedCns: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // SUB-MODE 1: REAL ALLEN INSTITUTE 3D HUMAN BRAIN & DEEP LIMBIC STRUCTURES!
  // =========================================================================
  const brainGroup = new THREE.Group();
  root.add(brainGroup);

  const brainHolder = new THREE.Group();
  brainGroup.add(brainHolder);

  const brainLoadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.015, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xeab308, transparent: true, opacity: 0.78 })
  );
  brainGroup.add(brainLoadRing);

  const cortexMats = [];
  const deepMats = [];
  let brainStreamStarted = false;

  const ensureBrainLoaded = () => {
    if (brainStreamStarted) return;
    brainStreamStarted = true;
    const brainMeta = NIH_ORGANS.brain;

    loadNihAlignedOrgan({
      url: brainMeta.url,
      tr: null,
      dim: brainMeta.dim,
      name: 'Allen 3D Human Brain',
      materialFn: (meshName, origMat) => {
        const clean = cleanBrainLabel(meshName);
        const isDeep = /hippocamp|amygdal|thalam|hypothal|brainstem|pons|medulla|midbrain|callosum|caudate|putamen|pallidus|ventricle|fornix|pituitary|pineal|cingulate/i.test(clean);
        const isCerebellum = /cerebell/i.test(clean);

        const cloneOne = (m) => {
          const cm = m.clone();
          cm.roughness = 0.42;
          cm.metalness = 0.04;
          if (isDeep) {
            cm.color = new THREE.Color(
              /hippocamp/i.test(clean) ? 0x06b6d4 :
              /amygdal/i.test(clean) ? 0xe11d48 :
              /thalam|hypothal/i.test(clean) ? 0xf59e0b :
              /pons|medulla|midbrain|brainstem/i.test(clean) ? 0x8b5cf6 :
              0xfacc15
            );
            cm.emissive = cm.color.clone().multiplyScalar(0.18);
            deepMats.push(cm);
          } else if (isCerebellum) {
            cm.color = new THREE.Color(0xd99b8c);
          } else {
            // Subtle warm pinkish-ivory cortical shading
            if (cm.color) cm.color.lerp(new THREE.Color(0xe6b8ad), 0.25);
            cortexMats.push(cm);
          }
          return cm;
        };
        return Array.isArray(origMat) ? origMat.map(cloneOne) : cloneOne(origMat);
      },
    })
      .then((model) => {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
        const sc = 2.05 / maxSpan;
        model.scale.multiplyScalar(sc);
        model.updateMatrixWorld(true);
        // MUST recompute bounding box AFTER scaling so Brain lands DEAD CENTER at (0, 0, 0)!
        const postBox = new THREE.Box3().setFromObject(model);
        const postCenter = new THREE.Vector3();
        postBox.getCenter(postCenter);
        model.position.sub(postCenter);

        model.traverse((ch) => {
          if (ch.isMesh) ch.userData.anatomyLabel = cleanBrainLabel(ch.name) || 'Cerebral Cortex (Allen Brain)';
        });

        brainHolder.add(model);
        brainLoadRing.visible = false;
        state.loadedBrain = true;
        applyGlassCortex();
      })
      .catch(() => {
        brainLoadRing.visible = false;
      });
  };

  const applyGlassCortex = () => {
    cortexMats.forEach((m) => {
      m.transparent = state.glassCortex;
      m.opacity = state.glassCortex ? 0.16 : 1.0;
      m.depthWrite = !state.glassCortex;
      m.needsUpdate = true;
    });
    deepMats.forEach((m) => {
      m.emissiveIntensity = state.glassCortex ? 0.65 : 0.18;
      m.needsUpdate = true;
    });
  };

  addPin(brainGroup, 'Frontal Lobe (Motor & Broca\'s Speech)', [0.02, 0.68, 0.92], '#0284c7', 'Executive decision-making, personality, Primary Motor Cortex (precentral gyrus), and Broca\'s expressive speech area (left inferior frontal gyrus).');
  addPin(brainGroup, 'Parietal Lobe (Somatosensory Cortex)', [0.42, 0.96, -0.18], '#0ea5e9', 'Primary Somatosensory Cortex (postcentral gyrus) processing touch, pain, temperature, proprioception & spatial awareness.');
  addPin(brainGroup, 'Temporal Lobe (Hearing & Wernicke\'s)', [0.96, -0.06, 0.06], '#d97706', 'Auditory cortex, Wernicke\'s language comprehension area, and deep medial Hippocampus/Amygdala memory & emotion centers.');
  addPin(brainGroup, 'Occipital Lobe (Primary Visual Cortex)', [-0.14, 0.18, -1.04], '#7c3aed', 'Posterior visual processing lobe (calcarine sulcus); stroke here causes contralateral homonymous hemianopia with macular sparing.');
  addPin(brainGroup, 'Cerebellum (Balance & Motor Precision)', [0.56, -0.62, -0.78], '#ec4899', 'Coordinates posture, gait, and smooth precision movement ("DANISH" signs of cerebellar lesion: Dysdiadochokinesia, Ataxia, Nystagmus, Intention tremor, Slurred speech, Hypotonia).');
  addPin(brainGroup, 'Brainstem (Midbrain · Pons · Medulla)', [-0.12, -0.88, -0.18], '#8b5cf6', 'Controls breathing, heart rate, blood pressure & consciousness (ARAS); houses nuclei of Cranial Nerves CN III–XII!');
  addPin(brainGroup, 'Deep Limbic: Thalamus · Hippocampus · Amygdala', [-0.62, 0.14, 0.14], '#eab308', 'Toggle "Glass Cortex" below to see inside! Thalamus = sensory relay; Hippocampus = memory consolidation; Amygdala = fear/emotion.');
  addPin(brainGroup, 'Circle of Willis (Brain Arterial Ring)', [0.36, -0.44, 0.34], '#dc2626', 'Protective arterial anastomosis at the base of the brain linking Internal Carotid & Basilar arteries; common site of saccular "berry" aneurysms.');

  // =========================================================================
  // SUB-MODE 2: FULL-BODY CNS & PERIPHERAL NERVOUS SYSTEM (BRAIN + SPINAL CORD + PLEXUSES!)
  // =========================================================================
  const cnsGroup = new THREE.Group();
  cnsGroup.visible = false;
  root.add(cnsGroup);

  const CNS_SCALE = 1.65;
  const cnsCcf = new THREE.Group();
  cnsCcf.scale.setScalar(CNS_SCALE);
  cnsCcf.position.set(0.02, 0.02, 0);
  cnsGroup.add(cnsCcf);

  const cnsLoadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.014, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 })
  );
  cnsLoadRing.position.set(0, 0.65, 0);
  cnsGroup.add(cnsLoadRing);

  let cnsStreamStarted = false;
  const ensureCnsLoaded = () => {
    if (cnsStreamStarted) return;
    cnsStreamStarted = true;

    // 1. REAL Allen Brain in exact NIH CCF head position
    loadNihAlignedOrgan({
      url: NIH_ORGANS.brain.url,
      tr: NIH_ORGANS.brain.tr,
      dim: NIH_ORGANS.brain.dim,
      name: 'Brain — CNS (Allen Institute)',
      materialFn: (_n, m) => {
        const cm = (Array.isArray(m) ? m[0] : m).clone();
        cm.color = new THREE.Color(0xf4c7a8);
        cm.roughness = 0.42;
        return cm;
      },
    })
      .then((m) => {
        cnsCcf.add(m);
        cnsLoadRing.visible = false;
        state.loadedCns = true;
      })
      .catch(() => {});

    // 2. REAL NIH CT Spinal Cord in exact posterior vertebral canal position
    loadNihAlignedOrgan({
      url: NIH_ORGANS.spinal_cord.url,
      tr: NIH_ORGANS.spinal_cord.tr,
      dim: NIH_ORGANS.spinal_cord.dim,
      name: 'Spinal Cord — CNS (NIH CT)',
      materialFn: () =>
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0x713f12,
          emissiveIntensity: 0.35,
          roughness: 0.3,
        }),
    })
      .then((m) => cnsCcf.add(m))
      .catch(() => {});

    // 3. REAL NIH Glass Body Contour
    loadNihAlignedOrgan({
      url: NIH_ORGANS.skin_shell.url,
      tr: NIH_ORGANS.skin_shell.tr,
      dim: NIH_ORGANS.skin_shell.dim,
      name: 'Anatomical Body Contour',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0x94a3b8,
          roughness: 0.44,
          transparent: true,
          opacity: 0.09,
          depthWrite: false,
        }),
    })
      .then((m) => cnsCcf.add(m))
      .catch(() => {});
  };

  // Anatomically routed Peripheral Nerve Plexuses emerging from exact NIH Spinal Cord coordinates (meters)
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x854d0e, emissiveIntensity: 0.32, roughness: 0.32 });
  const motorDotMat = new THREE.MeshBasicMaterial({ color: 0xfde047 }); // Efferent Motor (Gold)
  const sensoryDotMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 }); // Afferent Sensory (Cyan)
  const impulseGeo = new THREE.SphereGeometry(0.0085, 8, 8);
  const cnsImpulses = [];

  const addNervePath = (pts, radius, label, isSensory = false, pulseCount = 4, speed = 0.32) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 8, false), nerveMat);
    mesh.userData.anatomyLabel = label;
    cnsCcf.add(mesh);
    for (let i = 0; i < pulseCount; i++) {
      const dot = new THREE.Mesh(impulseGeo, isSensory ? sensoryDotMat : motorDotMat);
      cnsCcf.add(dot);
      cnsImpulses.push({ mesh: dot, curve, t: i / pulseCount, speed, reverse: isSensory });
    }
  };

  // Central Spinal Tract & Cauda Equina (Brainstem -> L1/L2 Conus -> S5)
  addNervePath([[0.0, 0.78, -0.02], [-0.005, 0.58, -0.04], [-0.005, 0.32, -0.06], [-0.005, 0.08, -0.05]], 0.0065, 'Spinal Cord & Cauda Equina', false, 6, 0.38);

  // Vagus Nerve (CN X — Parasympathetic trunk to Heart & GI tract)
  [-1, 1].forEach((s) => {
    addNervePath([[s * 0.015, 0.76, -0.01], [s * 0.032, 0.62, 0.01], [s * 0.025, 0.45, 0.02], [s * 0.018, 0.25, 0.0]], 0.0038, 'Vagus Nerve (CN X — Parasympathetic)', false, 3, 0.28);
  });

  // Brachial Plexus (C5–T1) -> Median, Ulnar & Radial Nerves down BOTH arms!
  [-1, 1].forEach((s) => {
    addNervePath(
      [
        [0.0, 0.64, -0.04],
        [s * 0.11, 0.58, -0.03],
        [s * 0.21, 0.51, -0.02],
        [s * 0.28, 0.32, 0.0],
        [s * 0.37, 0.14, 0.02],
        [s * 0.45, 0.01, 0.03],
      ],
      0.0055,
      'Brachial Plexus (C5–T1) → Median Nerve',
      false,
      5,
      0.34
    );
    addNervePath(
      [
        [s * 0.47, 0.0, 0.0],
        [s * 0.39, 0.14, -0.01],
        [s * 0.30, 0.32, -0.02],
        [s * 0.22, 0.50, -0.03],
        [s * 0.11, 0.56, -0.04],
        [0.0, 0.62, -0.04],
      ],
      0.0042,
      'Ulnar & Radial Sensory Pathway (Afferent)',
      true,
      4,
      0.30
    );
  });

  // Intercostal Nerves (T3–T10)
  for (let r = 0; r < 5; r++) {
    const y = 0.52 - r * 0.065;
    [-1, 1].forEach((s) => {
      addNervePath([[0.0, y, -0.055], [s * 0.095, y - 0.015, -0.02], [s * 0.125, y - 0.03, 0.04]], 0.0028, `Thoracic Intercostal Nerve (T${3 + r * 2})`, false, 0, 0);
    });
  }

  // Lumbosacral Plexus -> Sciatic Nerve (L4–S3, thickest nerve!) & Femoral Nerve (L2–L4) down BOTH legs!
  [-1, 1].forEach((s) => {
    // Sciatic -> Tibial & Common Fibular (Posterior thigh -> leg -> foot)
    addNervePath(
      [
        [0.0, 0.12, -0.05],
        [s * 0.085, -0.04, -0.05],
        [s * 0.105, -0.32, -0.04],
        [s * 0.105, -0.54, -0.05],
        [s * 0.11, -0.82, -0.03],
      ],
      0.0072,
      'Sciatic Nerve (L4–S3) → Tibial & Fibular',
      false,
      6,
      0.28
    );
    // Femoral & Saphenous Sensory return (Anterior thigh -> leg)
    addNervePath(
      [
        [s * 0.095, -0.78, 0.01],
        [s * 0.09, -0.52, 0.02],
        [s * 0.085, -0.26, 0.02],
        [s * 0.072, -0.02, -0.01],
        [0.0, 0.16, -0.04],
      ],
      0.0046,
      'Femoral Nerve (L2–L4) & Sensory Return',
      true,
      5,
      0.26
    );
  });

  addPin(cnsGroup, 'Brain & Cranial Nerves I–XII (Allen 3D)', [0.22, 1.38, 0.08], '#eab308', 'Central command center: 12 pairs of Cranial Nerves (CN I Olfactory → CN XII Hypoglossal; CN X Vagus controls heart & gut!).');
  addPin(cnsGroup, 'Brachial Plexus (C5–T1 → Arm/Hand)', [0.58, 0.88, 0.08], '#f59e0b', 'Roots → Trunks → Divisions → Cords → Branches ("Randy Travis Drinks Cold Beer"): Musculocutaneous, Axillary, Radial, Median, Ulnar!');
  addPin(cnsGroup, 'Spinal Cord & Conus Medullaris (L1–L2)', [-0.24, 0.56, -0.06], '#eab308', 'Real NIH CT spinal cord! Ends at L1–L2 (adult) so Lumbar Puncture is performed safely below at L3/L4 or L4/L5 (Cauda Equina).');
  addPin(cnsGroup, 'Median & Ulnar Nerves (Gold=Motor · Cyan=Sensory)', [-0.62, 0.32, 0.08], '#0284c7', 'Gold pulses = Efferent Motor signals to muscles; Cyan pulses = Afferent Sensory feedback returning to the dorsal spinal cord!');
  addPin(cnsGroup, 'Sciatic Nerve (L4–S3 — Largest Nerve!)', [0.34, -0.44, -0.06], '#dc2626', 'Exits pelvis below Piriformis muscle; splits at popliteal fossa into Tibial & Common Fibular nerves (IM buttock injections go Upper Outer Quadrant to avoid it!).');
  addPin(cnsGroup, 'Femoral & Common Fibular Nerves', [-0.34, -0.84, 0.08], '#eab308', 'Femoral (L2–L4) extends the knee; Common Fibular wraps around the fibular neck — injury causes "Foot Drop"!');

  // =========================================================================
  // SUB-MODE 3: 3D MYELINATED MOTOR NEURON & SYNAPTIC CLEFT (ACTION POTENTIAL!)
  // =========================================================================
  const neuronGroup = new THREE.Group();
  neuronGroup.visible = false;
  root.add(neuronGroup);

  const somaMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.32, clearcoat: 0.2, transparent: true, opacity: 0.88 });
  const nucleusMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.35 });
  const axonMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 });
  const myelinMat = new THREE.MeshPhysicalMaterial({ color: 0xfef08a, roughness: 0.28, clearcoat: 0.25, transparent: true, opacity: 0.92 });
  const terminalMat = new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.34, transparent: true, opacity: 0.78 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });

  // 1. Cell Body (Soma) + Nucleus + Branching Dendrites (Left side: x = -1.65)
  const soma = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 22), somaMat);
  soma.position.set(-1.62, 0.08, 0);
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), nucleusMat);
  nucleus.position.set(-1.62, 0.08, 0);
  neuronGroup.add(soma, nucleus);

  const dendDirs = [
    [-2.28, 0.62, 0.16],
    [-2.38, 0.24, -0.18],
    [-2.32, -0.28, 0.14],
    [-2.04, -0.62, -0.14],
    [-1.88, 0.72, -0.14],
    [-1.56, -0.60, 0.22],
    [-1.96, 0.14, 0.34],
  ];
  dendDirs.forEach(([dx, dy, dz], idx) => {
    const mid = new THREE.Vector3((-1.62 + dx) * 0.52, (0.08 + dy) * 0.56, dz * 0.52);
    const tip = new THREE.Vector3(dx, dy, dz);
    const dc = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.62, 0.08, 0), mid, tip]);
    const mainD = new THREE.Mesh(new THREE.TubeGeometry(dc, 16, 0.032, 8, false), somaMat);
    mainD.userData.anatomyLabel = 'Dendrite (Afferent Receptor Tree)';
    neuronGroup.add(mainD);
    // Secondary fine dendritic arbors
    [-1, 1].forEach((b) => {
      const subTip = tip.clone().add(new THREE.Vector3(-0.22, b * 0.18 + (idx % 2) * 0.05, b * 0.12));
      const subC = new THREE.CatmullRomCurve3([mid.clone().lerp(tip, 0.55), subTip]);
      const subD = new THREE.Mesh(new THREE.TubeGeometry(subC, 10, 0.015, 6, false), somaMat);
      subD.userData.anatomyLabel = 'Dendritic Arborization';
      neuronGroup.add(subD);
    });
  });

  // 2. Axon Core extending from Axon Hillock (-1.28) to Synaptic Bouton (+1.22)
  const axonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.32, 0.08, 0),
    new THREE.Vector3(-0.55, 0.12, 0.04),
    new THREE.Vector3(0.35, 0.04, -0.04),
    new THREE.Vector3(1.18, 0.08, 0),
  ]);
  const axonMesh = new THREE.Mesh(new THREE.TubeGeometry(axonCurve, 44, 0.052, 12, false), axonMat);
  axonMesh.userData.anatomyLabel = 'Axon (Axolemma & Axoplasm)';
  neuronGroup.add(axonMesh);

  // Tapered Axon Hillock cone smoothly bridging Soma to Axon
  const hillock = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 18), somaMat);
  hillock.rotation.z = -Math.PI / 2;
  hillock.position.set(-1.30, 0.08, 0);
  hillock.userData.anatomyLabel = 'Axon Hillock (-55 mV Trigger Zone)';
  neuronGroup.add(hillock);

  // 3. 5 Schwann Cell Myelin Sheath Segments (with bulging Schwann Cell Nuclei!) separated by Nodes of Ranvier!
  const schwannNucMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.36 });
  const myelinSegs = [];
  const nodePositions = [];
  for (let i = 0; i < 5; i++) {
    const tMid = 0.12 + i * 0.185;
    const pt = axonCurve.getPointAt(tMid);
    const tang = axonCurve.getTangentAt(tMid);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 10, 18), myelinMat.clone());
    seg.position.copy(pt);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang.normalize());
    seg.userData.anatomyLabel = 'Myelin Sheath (Schwann Cell Internode)';
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), schwannNucMat);
    nuc.scale.set(0.7, 1.35, 0.65);
    nuc.position.set(0.105, 0, 0.02);
    seg.add(nuc);
    neuronGroup.add(seg);
    myelinSegs.push(seg);

    // Node of Ranvier (Voltage-gated Na+ channel gap between myelin segments!)
    const tNode = Math.min(0.95, tMid + 0.092);
    nodePositions.push(axonCurve.getPointAt(tNode));
  }

  // 4. Presynaptic Axon Terminal Bouton (with internal Mitochondria) + Synaptic Cleft + Curved Postsynaptic Membrane!
  const bouton = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 22), terminalMat);
  bouton.scale.set(1.28, 1.04, 0.94);
  bouton.position.set(1.36, 0.08, 0);
  bouton.userData.anatomyLabel = 'Presynaptic Axon Terminal (Synaptic Bouton)';
  neuronGroup.add(bouton);

  // Internal Mitochondria powering neurotransmitter vesicle recycling
  const mitoMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  [[-0.06, 0.10, 0.06], [-0.08, -0.09, -0.05]].forEach(([mx, my, mz]) => {
    const mito = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.09, 6, 10), mitoMat);
    mito.position.set(1.34 + mx, 0.08 + my, mz);
    mito.rotation.z = 0.6;
    mito.userData.anatomyLabel = 'Presynaptic Mitochondrion (ATP for Vesicles)';
    neuronGroup.add(mito);
  });

  // Curved organic Postsynaptic Motor End-Plate / Dendritic Spine (Lathe/Sphere segment instead of flat box!)
  const postCurvePts = [];
  for (let i = 0; i <= 18; i++) {
    const a = -0.78 + (i / 18) * 1.56;
    postCurvePts.push(new THREE.Vector3(2.26 - Math.cos(a) * 0.38, 0.08 + Math.sin(a) * 0.64, 0));
  }
  const postMembrane = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(postCurvePts), 24, 0.14, 16, false),
    postMat
  );
  postMembrane.scale.set(0.85, 1.0, 2.2);
  postMembrane.userData.anatomyLabel = 'Postsynaptic Membrane (Motor End-Plate / Target Neuron)';
  neuronGroup.add(postMembrane);

  // Nicotinic / Neurotransmitter Receptor Channels embedded on Postsynaptic Membrane
  for (let r = -2; r <= 2; r++) {
    const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.28 }));
    rec.rotation.z = Math.PI / 2;
    rec.position.set(1.85 + Math.abs(r) * 0.025, 0.08 + r * 0.19, (r % 2) * 0.11);
    rec.userData.anatomyLabel = 'Ligand-Gated Receptor Channel (Nicotinic ACh / AMPA)';
    neuronGroup.add(rec);
  }

  // Glowing Action Potential Ring traveling along the Axon (jumps fast node-to-node when myelinated, crawls slowly when demyelinated!)
  const apHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.028, 10, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  apHalo.rotation.y = Math.PI / 2;
  neuronGroup.add(apHalo);

  // Neurotransmitter (ACh) vesicles crossing the Synaptic Cleft (+1.58 -> +1.85)
  const vesicles = [];
  const vesMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  for (let v = 0; v < 10; v++) {
    const vm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), vesMat);
    neuronGroup.add(vm);
    vesicles.push({ mesh: vm, phase: v / 10, yOff: ((v % 5) - 2) * 0.16, zOff: ((v % 3) - 1) * 0.11 });
  }

  addPin(neuronGroup, 'Dendrites & Cell Body (Soma)', [-1.85, 0.72, 0.16], '#0284c7', 'Receives excitatory (EPSP) & inhibitory (IPSP) signals; Nucleus & Nissl bodies synthesize proteins & neurotransmitters.');
  addPin(neuronGroup, 'Axon Hillock (-55 mV Trigger Zone)', [-1.18, -0.42, 0.14], '#eab308', 'All-or-none Action Potential fires here when membrane potential hits -55 mV (massive Voltage-Gated Na⁺ influx to +30 mV!).');
  addPin(neuronGroup, 'Myelin Sheath (Schwann / Oligodendrocyte)', [-0.36, 0.56, 0.16], '#f59e0b', 'Lipid insulation speeding conduction up to 120 m/s! Toggle "Demyelination (MS)" below to see what happens in Multiple Sclerosis!');
  addPin(neuronGroup, 'Nodes of Ranvier (Saltatory Conduction)', [0.36, -0.42, 0.16], '#eab308', 'Exposed gaps packed with Voltage-Gated Na⁺ channels — electrical impulse LEAPS node-to-node (Saltatory Conduction)!');
  addPin(neuronGroup, 'Synaptic Cleft & Neurotransmitters (ACh)', [1.68, 0.64, 0.16], '#16a34a', 'Action potential opens Ca²⁺ channels → Synaptic Vesicles release ACh/Glutamate across the 20 nm cleft to bind postsynaptic receptors!');
  addPin(neuronGroup, 'Postsynaptic Membrane & Receptors', [2.05, -0.52, 0.16], '#dc2626', 'Ligand-gated ion channels open to trigger the next neuron or skeletal muscle contraction (blocked in Myasthenia Gravis!).');

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      brainGroup.visible = state.subMode === 'brain_3d';
      cnsGroup.visible = state.subMode === 'cns_pns';
      neuronGroup.visible = state.subMode === 'neuron_synapse';
    }
    if (typeof params.glassCortex === 'boolean') {
      state.glassCortex = params.glassCortex;
      applyGlassCortex();
    }
    if (typeof params.demyelinated === 'boolean') {
      state.demyelinated = params.demyelinated;
      myelinSegs.forEach((seg, idx) => {
        // In MS demyelination, patchy plaques erode the myelin sheaths!
        const eroded = state.demyelinated && (idx === 1 || idx === 2 || idx === 3);
        seg.material.opacity = eroded ? 0.14 : 0.92;
        seg.material.color.setHex(eroded ? 0xef4444 : 0xfef08a);
        seg.scale.setScalar(eroded ? 0.72 : 1.0);
        seg.material.needsUpdate = true;
      });
    }
    if (typeof params.playing === 'boolean') state.playing = params.playing;
  };

  let apPhase = 0;

  const update = (time, dt) => {
    if (brainGroup.visible) {
      if (!brainStreamStarted) ensureBrainLoaded();
      if (brainLoadRing.visible) brainLoadRing.rotation.z = time * 2.4;
    }
    if (cnsGroup.visible) {
      if (!cnsStreamStarted) ensureCnsLoaded();
      if (cnsLoadRing.visible) cnsLoadRing.rotation.z = time * 2.4;
      if (state.playing) {
        for (let i = 0; i < cnsImpulses.length; i++) {
          const p = cnsImpulses[i];
          p.t = (p.t + p.speed * dt) % 1.0;
          p.curve.getPointAt(p.t, p.mesh.position);
        }
      }
    }
    if (neuronGroup.visible && state.playing) {
      // Dramatic physiological speed difference: Myelinated Saltatory (120 m/s) vs. Demyelinated MS Crawl (12 m/s)!
      const speed = state.demyelinated ? 0.16 : 0.72;
      apPhase = (apPhase + dt * speed) % 1.0;

      if (!state.demyelinated) {
        // Saltatory jump between Nodes of Ranvier!
        const idx = Math.min(nodePositions.length - 1, Math.floor(apPhase * nodePositions.length));
        apHalo.position.lerp(nodePositions[idx], Math.min(1, dt * 22));
      } else {
        axonCurve.getPointAt(apPhase, apHalo.position);
      }
      const pulse = 1.0 + Math.sin(time * 14) * 0.15;
      apHalo.scale.setScalar(pulse);

      // Neurotransmitter vesicles diffusing across synaptic cleft
      const vesSpeed = state.demyelinated ? 0.2 : 0.65;
      vesicles.forEach((v) => {
        v.phase = (v.phase + dt * vesSpeed) % 1.0;
        v.mesh.position.set(1.56 + v.phase * 0.30, 0.08 + v.yOff, v.zOff);
      });
    }
  };

  const getCameraForSubMode = (sub) => {
    if (sub === 'cns_pns') return { pos: [0.16, 0.10, 5.85], target: [0.02, 0.0, 0] };
    if (sub === 'neuron_synapse') return { pos: [0.15, 0.32, 5.45], target: [0.05, 0.06, 0] };
    return { pos: [2.55, 0.58, 3.15], target: [0.0, 0.02, 0] }; // crisp 3/4 lateral-anterior clinical Brain view!
  };

  const getTelemetry = () => ({
    subMode: state.subMode,
    glassCortex: state.glassCortex,
    demyelinated: state.demyelinated,
    conductionVelocity: state.demyelinated ? '12 m/s (Slowed — Demyelination!)' : '120 m/s (Saltatory Myelinated)',
  });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    getCameraForSubMode,
    get defaultCamera() {
      return getCameraForSubMode(state.subMode);
    },
  };
}
