import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';

/**
 * Helper: tags every mesh inside an Object3D with structureId & layerId
 * so raycasting, hiding, isolating, and opacity sliders work cleanly.
 */
function tagStructure(obj, structureId, layerId, explodeVec = [0, 0, 0]) {
  obj.userData.structureId = structureId;
  obj.userData.layerId = layerId;
  obj.userData.basePosition = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(...explodeVec);
  obj.traverse((child) => {
    if (child.isMesh) {
      child.userData.structureId = structureId;
      child.userData.layerId = layerId;
      child.castShadow = layerId !== 'skin';
      child.receiveShadow = true;
    }
  });
  return obj;
}

function makeTube(points, radius, mat, radialSegs = 12, tubularSegs = 28) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
  return { mesh: new THREE.Mesh(geo, mat), curve };
}

function makeLongBone(p1, p2, rMid, rEnds, mat) {
  const group = new THREE.Group();
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(v1, v2).multiplyScalar(0.5);

  // Tapered organic bone shaft using LatheGeometry
  const lathePts = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = (t - 0.5) * len;
    const flare = Math.pow(Math.abs(t - 0.5) * 2, 2.8);
    const r = rMid + (rEnds - rMid) * flare;
    lathePts.push(new THREE.Vector2(Math.max(0.005, r), y));
  }
  const shaftGeo = new THREE.LatheGeometry(lathePts, 14);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  // Epiphyses (condyle knobs)
  const topKnob = new THREE.Mesh(new THREE.SphereGeometry(rEnds * 1.15, 14, 12), mat);
  topKnob.position.y = len * 0.5;
  topKnob.scale.set(1.1, 0.85, 1.0);

  const botKnob = new THREE.Mesh(new THREE.SphereGeometry(rEnds * 1.1, 14, 12), mat);
  botKnob.position.y = -len * 0.5;
  botKnob.scale.set(1.2, 0.78, 0.95);

  group.add(shaft, topKnob, botKnob);
  group.position.copy(mid);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return group;
}

export function buildBodyExplorer() {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'BodyExplorerRoot';

  const layerGroups = {
    skin: new THREE.Group(),
    muscular: new THREE.Group(),
    circulatory: new THREE.Group(),
    respiratory: new THREE.Group(),
    digestive: new THREE.Group(),
    urinary: new THREE.Group(),
    nervous: new THREE.Group(),
    skeletal: new THREE.Group(),
  };

  Object.entries(layerGroups).forEach(([key, g]) => {
    g.name = `layer_${key}`;
    root.add(g);
  });

  const structures = {};
  const register = (id, group, layerId, explodeVec) => {
    tagStructure(group, id, layerId, explodeVec);
    layerGroups[layerId].add(group);
    structures[id] = group;
  };

  // Materials factory (cloned per structure so highlight & opacity stay independent)
  const boneMat = () =>
    new THREE.MeshStandardMaterial({
      color: 0xefe7d6,
      map: textures.bone,
      roughness: 0.48,
      metalness: 0.05,
      transparent: true,
      opacity: 1,
    });

  const muscleMat = (tint = 0xc64444) =>
    new THREE.MeshStandardMaterial({
      color: tint,
      map: textures.muscle,
      roughness: 0.42,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
    });

  // =========================================================================
  // 1. SKELETAL SYSTEM
  // =========================================================================
  // --- Skull ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 28, 22), m);
    cranium.position.set(0, 1.61, -0.01);
    cranium.scale.set(0.88, 1.04, 1.02);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.07), m);
    brow.position.set(0, 1.61, 0.11);

    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.082, 0.14, 16), m);
    face.position.set(0, 1.51, 0.055);
    face.scale.set(1.0, 1, 0.85);

    // Eye sockets (dark orbital cavities)
    const orbitMat = new THREE.MeshStandardMaterial({ color: 0x1a1c24, roughness: 0.9, transparent: true, opacity: 1 });
    [-0.046, 0.046].forEach((x) => {
      const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 12), orbitMat);
      orbit.position.set(x, 1.565, 0.125);
      orbit.scale.set(1.1, 0.9, 0.55);
      g.add(orbit);
    });

    // Nasal cavity
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.04, 6), orbitMat);
    nose.position.set(0, 1.52, 0.135);
    g.add(nose);

    // Mandible (jaw)
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.088, 1.50, 0.02),
      new THREE.Vector3(-0.072, 1.41, 0.07),
      new THREE.Vector3(0, 1.39, 0.125),
      new THREE.Vector3(0.072, 1.41, 0.07),
      new THREE.Vector3(0.088, 1.50, 0.02),
    ]);
    const mandible = new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 20, 0.024, 10, false), m);

    g.add(cranium, brow, face, mandible);
    register('skull', g, 'skeletal', [0, 0.25, 0]);
  }

  // --- Vertebral Column (Spine) ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    const discMat = new THREE.MeshStandardMaterial({ color: 0x8eaac4, roughness: 0.6, transparent: true, opacity: 1 });
    const count = 24;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0 = C1, 1 = L5
      const y = 1.38 - t * 1.06;
      const z = -0.075 + Math.sin(t * Math.PI * 2.15) * 0.032;
      const scale = 0.028 + t * 0.02;

      const body = new THREE.Mesh(new THREE.CylinderGeometry(scale, scale * 1.04, 0.032, 12), m);
      body.position.set(0, y, z);
      g.add(body);

      // Spinous process pointing posteriorly
      const spinous = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.042), m);
      spinous.position.set(0, y - 0.005, z - scale - 0.014);
      g.add(spinous);

      // Transverse processes
      const trans = new THREE.Mesh(new THREE.BoxGeometry(scale * 3.1, 0.014, 0.014), m);
      trans.position.set(0, y, z - scale * 0.5);
      g.add(trans);

      // Intervertebral disc
      if (i < count - 1) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(scale * 0.96, scale * 0.96, 0.011, 12), discMat);
        disc.position.set(0, y - 0.022, z);
        g.add(disc);
      }
    }
    register('spine', g, 'skeletal', [0, 0, -0.35]);
  }

  // --- Thoracic Cage (Ribs & Sternum) ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    const cartMat = new THREE.MeshStandardMaterial({ color: 0xb7cad9, roughness: 0.45, transparent: true, opacity: 1 });

    // Sternum (Manubrium + Body + Xiphoid)
    const manubrium = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.068, 0.024), m);
    manubrium.position.set(0, 1.19, 0.145);
    const sternBody = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.21, 0.022), m);
    sternBody.position.set(0, 1.045, 0.155);
    const xiphoid = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), cartMat);
    xiphoid.rotation.x = Math.PI;
    xiphoid.position.set(0, 0.915, 0.148);
    g.add(manubrium, sternBody, xiphoid);

    // 12 pairs of curved ribs
    for (let r = 0; r < 12; r++) {
      const t = r / 11;
      const yBack = 1.25 - t * 0.44;
      const yFront = yBack - 0.045 - t * 0.03;
      const width = 0.145 + Math.sin(t * Math.PI * 0.85 + 0.15) * 0.115;
      const depth = 0.11 + Math.sin(t * Math.PI * 0.8 + 0.2) * 0.055;
      const isFloating = r >= 10;
      const isFalse = r >= 7 && r < 10;

      [-1, 1].forEach((side) => {
        const pts = [
          new THREE.Vector3(side * 0.032, yBack, -0.075),
          new THREE.Vector3(side * width * 0.82, yBack - 0.012, -0.04),
          new THREE.Vector3(side * width, (yBack + yFront) * 0.5, 0.035),
        ];
        if (!isFloating) {
          pts.push(new THREE.Vector3(side * width * 0.65, yFront, depth));
          if (!isFalse) {
            pts.push(new THREE.Vector3(side * 0.032, yFront + 0.01, 0.15));
          } else {
            pts.push(new THREE.Vector3(side * 0.075, yFront + 0.055, 0.142));
          }
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.0115, 8, false), m);
        g.add(tube);
      });
    }
    register('ribcage', g, 'skeletal', [0, 0.05, 0.18]);
  }

  // --- Clavicle & Scapula ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    [-1, 1].forEach((side) => {
      // S-shaped Clavicle
      const { mesh: clav } = makeTube(
        [
          [side * 0.035, 1.23, 0.142],
          [side * 0.14, 1.245, 0.145],
          [side * 0.24, 1.235, 0.08],
          [side * 0.34, 1.24, 0.02],
        ],
        0.015,
        m,
        10,
        18
      );
      g.add(clav);

      // Triangular Scapula
      const scap = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.23, 3), m);
      scap.rotation.set(Math.PI, side * 0.35, side * -0.18);
      scap.scale.set(0.95, 1.0, 0.22);
      scap.position.set(side * 0.19, 1.09, -0.13);
      g.add(scap);
    });
    register('clavicle', g, 'skeletal', [0, 0.18, 0.08]);
  }

  // --- Pelvis ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    // Sacrum
    const sacrum = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.19, 5), m);
    sacrum.rotation.x = Math.PI;
    sacrum.scale.set(1.0, 1.0, 0.45);
    sacrum.position.set(0, 0.24, -0.08);
    g.add(sacrum);

    // Iliac wings + Ischium + Pubic arch
    [-1, 1].forEach((side) => {
      const ilium = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), m);
      ilium.scale.set(0.92, 1.05, 0.36);
      ilium.position.set(side * 0.155, 0.31, -0.02);
      ilium.rotation.set(0.25, side * 0.62, side * -0.28);
      g.add(ilium);

      const ischium = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.02, 10, 18), m);
      ischium.position.set(side * 0.095, 0.15, 0.01);
      ischium.rotation.y = side * 0.45;
      g.add(ischium);
    });

    const pubis = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.032), m);
    pubis.position.set(0, 0.145, 0.085);
    g.add(pubis);

    register('pelvis', g, 'skeletal', [0, -0.08, -0.12]);
  }

  // --- Humerus (Both Upper Arms) ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    [-1, 1].forEach((side) => {
      g.add(makeLongBone([side * 0.36, 1.18, 0.0], [side * 0.43, 0.68, -0.01], 0.022, 0.038, m));
    });
    register('humerus', g, 'skeletal', [0.12, 0, 0]);
  }

  // --- Forearm Bones (Radius & Ulna + Hands) ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    [-1, 1].forEach((side) => {
      // Radius (lateral) & Ulna (medial)
      g.add(makeLongBone([side * 0.44, 0.66, 0.005], [side * 0.50, 0.22, 0.045], 0.014, 0.022, m));
      g.add(makeLongBone([side * 0.415, 0.67, -0.015], [side * 0.465, 0.22, 0.03], 0.014, 0.023, m));
      // Simplified carpal/metacarpal hand skeleton
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.085, 0.022), m);
      palm.position.set(side * 0.495, 0.14, 0.045);
      palm.rotation.z = side * 0.1;
      g.add(palm);
      for (let f = -1.5; f <= 1.5; f += 1) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.09, 6), m);
        finger.position.set(side * 0.495 + f * 0.016, 0.055, 0.048);
        g.add(finger);
      }
    });
    register('forearm_bones', g, 'skeletal', [0.16, -0.06, 0.04]);
  }

  // --- Femur (Both Thighs) ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    [-1, 1].forEach((side) => {
      // Femoral neck + head into acetabulum
      g.add(makeLongBone([side * 0.13, 0.17, 0.0], [side * 0.21, 0.13, 0.0], 0.024, 0.034, m));
      // Main shaft angling slightly inward to knee
      g.add(makeLongBone([side * 0.20, 0.14, 0.0], [side * 0.145, -0.56, 0.01], 0.028, 0.046, m));
    });
    register('femur', g, 'skeletal', [0, -0.15, 0]);
  }

  // --- Tibia, Fibula, Patella & Feet ---
  {
    const g = new THREE.Group();
    const m = boneMat();
    [-1, 1].forEach((side) => {
      // Patella (kneecap)
      const patella = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), m);
      patella.scale.set(0.95, 1.05, 0.55);
      patella.position.set(side * 0.145, -0.57, 0.065);
      g.add(patella);

      // Tibia (thick medial)
      g.add(makeLongBone([side * 0.14, -0.60, 0.01], [side * 0.13, -1.24, -0.01], 0.023, 0.04, m));
      // Fibula (slender lateral)
      g.add(makeLongBone([side * 0.185, -0.63, -0.01], [side * 0.17, -1.25, -0.02], 0.011, 0.018, m));

      // Foot bones
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.042, 0.21), m);
      foot.position.set(side * 0.145, -1.28, 0.055);
      g.add(foot);
    });
    register('tibia_fibula', g, 'skeletal', [0, -0.26, 0]);
  }

  // =========================================================================
  // 2. NERVOUS SYSTEM
  // =========================================================================
  // --- Brain ---
  {
    const g = new THREE.Group();
    const brainMat = new THREE.MeshStandardMaterial({
      color: 0xf2bdb0,
      map: textures.brain,
      roughness: 0.45,
      metalness: 0.05,
      transparent: true,
      opacity: 1,
    });
    [-1, 1].forEach((side) => {
      const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 20), brainMat);
      hemi.scale.set(0.68, 0.92, 1.18);
      hemi.position.set(side * 0.048, 1.635, -0.005);
      g.add(hemi);
    });
    // Cerebellum
    const cerebMat = new THREE.MeshStandardMaterial({ color: 0xdca094, map: textures.brain, roughness: 0.55, transparent: true, opacity: 1 });
    [-1, 1].forEach((side) => {
      const cereb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), cerebMat);
      cereb.scale.set(1.0, 0.78, 0.85);
      cereb.position.set(side * 0.038, 1.525, -0.078);
      g.add(cereb);
    });
    // Brainstem (pons + medulla)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.016, 0.12, 12), cerebMat);
    stem.position.set(0, 1.50, -0.032);
    stem.rotation.x = 0.22;
    g.add(stem);

    register('brain', g, 'nervous', [0, 0.45, 0]);
  }

  // --- Spinal Cord & Major Nerves ---
  {
    const g = new THREE.Group();
    const nerveMat = new THREE.MeshStandardMaterial({
      color: 0xf6d365,
      emissive: 0x3b2c06,
      roughness: 0.4,
      transparent: true,
      opacity: 1,
    });
    const { mesh: cord } = makeTube(
      [
        [0, 1.44, -0.055],
        [0, 1.15, -0.088],
        [0, 0.85, -0.095],
        [0, 0.56, -0.068],
      ],
      0.014,
      nerveMat,
      10,
      24
    );
    g.add(cord);

    // Brachial plexus + Sciatic nerves
    [-1, 1].forEach((side) => {
      const { mesh: armNerve } = makeTube(
        [
          [side * 0.015, 1.24, -0.07],
          [side * 0.22, 1.20, -0.02],
          [side * 0.37, 1.08, -0.01],
          [side * 0.43, 0.65, -0.02],
          [side * 0.47, 0.26, 0.02],
        ],
        0.006,
        nerveMat,
        8,
        20
      );
      const { mesh: sciatic } = makeTube(
        [
          [side * 0.015, 0.56, -0.068],
          [side * 0.09, 0.25, -0.065],
          [side * 0.17, -0.15, -0.04],
          [side * 0.15, -0.60, -0.02],
          [side * 0.15, -1.10, -0.03],
        ],
        0.0075,
        nerveMat,
        8,
        20
      );
      g.add(armNerve, sciatic);
    });
    register('spinal_cord', g, 'nervous', [0, 0.04, -0.52]);
  }

  // =========================================================================
  // 3. CIRCULATORY SYSTEM (Heart + Arteries + Veins + Animated Blood Flow)
  // =========================================================================
  let heartMeshGroup = null;
  const bodyBloodParticles = [];

  // --- Heart ---
  {
    const g = new THREE.Group();
    const hMat = new THREE.MeshStandardMaterial({
      color: 0xc82838,
      emissive: 0x260409,
      roughness: 0.34,
      metalness: 0.08,
      transparent: true,
      opacity: 1,
    });
    const heartCore = new THREE.Group();
    heartCore.position.set(0.032, 0.99, 0.055);

    const ventricles = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.145, 18), hMat);
    ventricles.rotation.set(Math.PI, 0, -0.34);
    ventricles.scale.set(1.05, 1.0, 0.85);
    ventricles.position.set(0.012, -0.022, 0.008);

    const rightAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), hMat);
    rightAtrium.position.set(-0.035, 0.032, 0.005);

    const leftAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), hMat);
    leftAtrium.position.set(0.03, 0.038, -0.015);

    // Coronary surface arteries
    const corMat = new THREE.MeshStandardMaterial({ color: 0xff3b4e, roughness: 0.3, transparent: true, opacity: 1 });
    const { mesh: lad } = makeTube(
      [
        [0.0, 0.04, 0.05],
        [0.015, 0.0, 0.062],
        [0.03, -0.055, 0.045],
      ],
      0.0045,
      corMat,
      6,
      10
    );

    heartCore.add(ventricles, rightAtrium, leftAtrium, lad);
    heartMeshGroup = heartCore;
    g.add(heartCore);
    register('heart', g, 'circulatory', [0.05, 0.04, 0.36]);
  }

  // --- Arteries (Red) ---
  const arteryCurves = [];
  {
    const g = new THREE.Group();
    const artMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0x36060b,
      roughness: 0.32,
      metalness: 0.1,
      transparent: true,
      opacity: 1,
    });

    // Aortic arch -> Descending aorta
    const aorta = makeTube(
      [
        [0.02, 1.05, 0.055],
        [0.01, 1.155, 0.045],
        [0.045, 1.16, 0.0],
        [0.028, 1.04, -0.03],
        [0.018, 0.72, -0.032],
        [0.012, 0.38, -0.025],
      ],
      0.016,
      artMat,
      12,
      30
    );
    g.add(aorta.mesh);
    arteryCurves.push(aorta.curve);

    // Carotids + Subclavian/Brachial + Iliac/Femoral
    [-1, 1].forEach((side) => {
      const carotid = makeTube(
        [
          [0.015, 1.15, 0.035],
          [side * 0.038, 1.28, 0.02],
          [side * 0.042, 1.50, 0.01],
        ],
        0.007,
        artMat,
        8,
        14
      );
      const brachial = makeTube(
        [
          [0.02, 1.15, 0.025],
          [side * 0.22, 1.19, 0.035],
          [side * 0.36, 1.08, 0.015],
          [side * 0.42, 0.65, 0.015],
          [side * 0.47, 0.25, 0.04],
        ],
        0.007,
        artMat,
        8,
        20
      );
      const femoral = makeTube(
        [
          [0.012, 0.38, -0.025],
          [side * 0.11, 0.18, 0.02],
          [side * 0.16, -0.20, 0.025],
          [side * 0.145, -0.60, 0.005],
          [side * 0.135, -1.16, 0.01],
        ],
        0.009,
        artMat,
        8,
        22
      );
      g.add(carotid.mesh, brachial.mesh, femoral.mesh);
      arteryCurves.push(brachial.curve, femoral.curve);
    });

    register('arteries', g, 'circulatory', [0.18, 0, 0.28]);
  }

  // --- Veins (Blue) ---
  const veinCurves = [];
  {
    const g = new THREE.Group();
    const veinMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x091c42,
      roughness: 0.35,
      metalness: 0.1,
      transparent: true,
      opacity: 1,
    });

    // Superior & Inferior Vena Cava
    const ivc = makeTube(
      [
        [-0.028, 0.38, -0.02],
        [-0.032, 0.72, -0.015],
        [-0.035, 1.01, 0.035],
      ],
      0.016,
      veinMat,
      12,
      20
    );
    const svc = makeTube(
      [
        [-0.03, 1.24, 0.025],
        [-0.032, 1.07, 0.04],
      ],
      0.015,
      veinMat,
      12,
      12
    );
    g.add(ivc.mesh, svc.mesh);
    veinCurves.push(ivc.curve);

    [-1, 1].forEach((side) => {
      const jugular = makeTube(
        [
          [side * 0.056, 1.50, 0.015],
          [side * 0.052, 1.28, 0.025],
          [-0.03, 1.21, 0.025],
        ],
        0.007,
        veinMat,
        8,
        14
      );
      const legVein = makeTube(
        [
          [side * 0.155, -1.16, 0.005],
          [side * 0.165, -0.60, 0.0],
          [side * 0.18, -0.20, 0.018],
          [side * 0.125, 0.18, 0.015],
          [-0.028, 0.38, -0.02],
        ],
        0.0085,
        veinMat,
        8,
        22
      );
      g.add(jugular.mesh, legVein.mesh);
      veinCurves.push(legVein.curve);
    });

    // Subtle glowing blood flow particles inside circulatory layer
    const redPartGeo = new THREE.SphereGeometry(0.012, 8, 8);
    const redPartMat = new THREE.MeshBasicMaterial({ color: 0xff5e6c });
    const bluePartMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });

    arteryCurves.forEach((curve) => {
      for (let i = 0; i < 6; i++) {
        const dot = new THREE.Mesh(redPartGeo, redPartMat);
        g.add(dot);
        bodyBloodParticles.push({ mesh: dot, curve, t: i / 6, speed: 0.24 });
      }
    });
    veinCurves.forEach((curve) => {
      for (let i = 0; i < 6; i++) {
        const dot = new THREE.Mesh(redPartGeo, bluePartMat);
        g.add(dot);
        bodyBloodParticles.push({ mesh: dot, curve, t: i / 6, speed: 0.20 });
      }
    });

    register('veins', g, 'circulatory', [-0.18, 0, 0.28]);
  }

  // =========================================================================
  // 4. RESPIRATORY SYSTEM (Trachea + Animated Lungs)
  // =========================================================================
  let lungsGroup = null;
  {
    // Trachea & Bronchi
    const g = new THREE.Group();
    const trMat = new THREE.MeshStandardMaterial({ color: 0xdbe5ee, roughness: 0.45, transparent: true, opacity: 0.95 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.25, 14), trMat);
    pipe.position.set(0, 1.25, 0.018);
    g.add(pipe);

    // Cartilaginous C-rings
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x9ec5e6, roughness: 0.4, transparent: true, opacity: 0.95 });
    for (let i = 0; i < 10; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0045, 6, 16), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 1.35 - i * 0.023, 0.018);
      g.add(ring);
    }

    // Left & Right Main Bronchi
    const { mesh: rBronch } = makeTube([[0, 1.13, 0.018], [-0.085, 1.07, 0.01]], 0.014, trMat, 10, 10);
    const { mesh: lBronch } = makeTube([[0, 1.13, 0.018], [0.09, 1.06, 0.01]], 0.013, trMat, 10, 10);
    g.add(rBronch, lBronch);
    register('trachea', g, 'respiratory', [0, 0.22, 0.24]);
  }

  {
    const g = new THREE.Group();
    const lungMat = new THREE.MeshStandardMaterial({
      color: 0xe3949f,
      map: textures.lung,
      roughness: 0.52,
      metalness: 0.04,
      transparent: true,
      opacity: 0.92,
    });

    const breathPivot = new THREE.Group();
    breathPivot.position.set(0, 1.04, 0.015);

    // Right lung (anatomical right = -X on screen facing viewer) — slightly larger (3 lobes)
    const rLung = new THREE.Mesh(new THREE.SphereGeometry(0.115, 22, 18), lungMat);
    rLung.scale.set(0.84, 1.58, 0.88);
    rLung.position.set(-0.112, 0, 0);
    rLung.rotation.z = -0.09;

    // Left lung (+X) — slightly narrower to leave cardiac notch for heart
    const lLung = new THREE.Mesh(new THREE.SphereGeometry(0.108, 22, 18), lungMat);
    lLung.scale.set(0.78, 1.54, 0.86);
    lLung.position.set(0.114, 0.005, 0);
    lLung.rotation.z = 0.09;

    breathPivot.add(rLung, lLung);
    lungsGroup = breathPivot;
    g.add(breathPivot);
    register('lungs', g, 'respiratory', [0, 0.06, 0.3]);
  }

  // =========================================================================
  // 5. DIGESTIVE SYSTEM (Liver, Stomach, Intestines)
  // =========================================================================
  // --- Liver & Gallbladder ---
  {
    const g = new THREE.Group();
    const liverMat = new THREE.MeshStandardMaterial({
      color: 0x8f332c,
      roughness: 0.35,
      metalness: 0.08,
      transparent: true,
      opacity: 0.95,
    });
    const rLobe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), liverMat);
    rLobe.scale.set(1.18, 0.72, 0.84);
    rLobe.position.set(-0.088, 0.73, 0.048);
    rLobe.rotation.z = 0.22;

    const lLobe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), liverMat);
    lLobe.scale.set(1.25, 0.58, 0.65);
    lLobe.position.set(0.015, 0.755, 0.068);
    lLobe.rotation.z = 0.14;

    // Gallbladder (green pear sac tucked underneath)
    const gbMat = new THREE.MeshStandardMaterial({ color: 0x3b9b56, roughness: 0.35, transparent: true, opacity: 0.95 });
    const gb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), gbMat);
    gb.scale.set(0.8, 1.35, 0.8);
    gb.position.set(-0.065, 0.665, 0.085);

    g.add(rLobe, lLobe, gb);
    register('liver', g, 'digestive', [-0.28, -0.02, 0.24]);
  }

  // --- Stomach ---
  {
    const g = new THREE.Group();
    const stomMat = new THREE.MeshStandardMaterial({
      color: 0xd98766,
      roughness: 0.42,
      transparent: true,
      opacity: 0.95,
    });
    const { mesh: esoph } = makeTube([[0, 1.24, -0.015], [0.01, 0.82, 0.01], [0.055, 0.75, 0.04]], 0.012, stomMat, 10, 16);
    const { mesh: jBody } = makeTube(
      [
        [0.055, 0.75, 0.045],
        [0.115, 0.74, 0.045],
        [0.125, 0.66, 0.062],
        [0.075, 0.62, 0.072],
        [0.015, 0.64, 0.055],
      ],
      0.044,
      stomMat,
      16,
      20
    );
    g.add(esoph, jBody);
    register('stomach', g, 'digestive', [0.26, -0.02, 0.26]);
  }

  // --- Small & Large Intestines ---
  {
    const g = new THREE.Group();
    const smallMat = new THREE.MeshStandardMaterial({ color: 0xe29f88, roughness: 0.48, transparent: true, opacity: 0.95 });
    const colonMat = new THREE.MeshStandardMaterial({ color: 0xc27763, roughness: 0.52, transparent: true, opacity: 0.95 });

    // Coiled small intestine
    const sPts = [];
    for (let i = 0; i <= 42; i++) {
      const t = i / 42;
      const y = 0.56 - t * 0.24;
      const x = Math.sin(t * Math.PI * 7) * (0.088 - t * 0.018);
      const z = 0.055 + Math.cos(t * Math.PI * 7) * 0.024;
      sPts.push([x, y, z]);
    }
    g.add(makeTube(sPts, 0.018, smallMat, 10, 64).mesh);

    // Framed large intestine (Ascending -> Transverse -> Descending -> Sigmoid -> Rectum)
    const cPts = [
      [-0.12, 0.34, 0.045],
      [-0.125, 0.56, 0.045],
      [-0.08, 0.60, 0.075],
      [0.0, 0.585, 0.085],
      [0.09, 0.60, 0.072],
      [0.125, 0.54, 0.045],
      [0.12, 0.33, 0.042],
      [0.055, 0.27, 0.025],
      [0.0, 0.20, 0.0],
    ];
    g.add(makeTube(cPts, 0.027, colonMat, 12, 42).mesh);

    register('intestines', g, 'digestive', [0, -0.14, 0.34]);
  }

  // =========================================================================
  // 6. URINARY & LYMPHATIC (Kidneys, Bladder, Spleen)
  // =========================================================================
  // --- Kidneys & Ureters ---
  {
    const g = new THREE.Group();
    const kidMat = new THREE.MeshStandardMaterial({ color: 0x8c3b36, roughness: 0.38, transparent: true, opacity: 0.98 });
    const ureterMat = new THREE.MeshStandardMaterial({ color: 0xe3ccb0, roughness: 0.45, transparent: true, opacity: 0.98 });

    [-1, 1].forEach((side) => {
      const yOff = side === -1 ? -0.022 : 0.0; // Right kidney slightly lower due to liver!
      const kid = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), kidMat);
      kid.scale.set(0.75, 1.35, 0.62);
      kid.position.set(side * 0.092, 0.635 + yOff, -0.045);
      kid.rotation.z = side * -0.18;
      g.add(kid);

      const { mesh: ureter } = makeTube(
        [
          [side * 0.072, 0.62 + yOff, -0.04],
          [side * 0.068, 0.42, -0.02],
          [side * 0.032, 0.22, 0.045],
        ],
        0.006,
        ureterMat,
        8,
        14
      );
      g.add(ureter);
    });
    register('kidneys', g, 'urinary', [0, 0, -0.34]);
  }

  // --- Urinary Bladder ---
  {
    const g = new THREE.Group();
    const bladMat = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.4, transparent: true, opacity: 0.98 });
    const blad = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), bladMat);
    blad.scale.set(1.05, 0.92, 0.95);
    blad.position.set(0, 0.215, 0.055);
    g.add(blad);
    register('bladder', g, 'urinary', [0, -0.18, 0.24]);
  }

  // --- Spleen ---
  {
    const g = new THREE.Group();
    const splMat = new THREE.MeshStandardMaterial({ color: 0x73324d, roughness: 0.36, transparent: true, opacity: 0.98 });
    const spl = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 14), splMat);
    spl.scale.set(0.72, 1.15, 0.92);
    spl.position.set(0.165, 0.72, -0.015);
    spl.rotation.z = 0.25;
    g.add(spl);
    register('spleen', g, 'urinary', [0.3, 0, -0.14]);
  }

  // =========================================================================
  // 7. MUSCULAR SYSTEM (Striated Muscle Groups + Animated Diaphragm)
  // =========================================================================
  let diaphragmMesh = null;

  // --- Pectoralis Major ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xc84343);
    [-1, 1].forEach((side) => {
      const pec = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), m);
      pec.scale.set(1.25, 0.92, 0.42);
      pec.position.set(side * 0.135, 1.09, 0.162);
      pec.rotation.set(-0.08, side * -0.22, side * -0.14);
      g.add(pec);
    });
    register('pectoralis_major', g, 'muscular', [0, 0.08, 0.56]);
  }

  // --- Deltoid ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xb83c3c);
    [-1, 1].forEach((side) => {
      const delt = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 14), m);
      delt.scale.set(0.85, 1.38, 0.92);
      delt.position.set(side * 0.37, 1.13, 0.005);
      delt.rotation.z = side * -0.16;
      g.add(delt);
    });
    register('deltoid', g, 'muscular', [0.34, 0.12, 0.14]);
  }

  // --- Biceps Brachii ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xcf4646);
    [-1, 1].forEach((side) => {
      const bic = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.22, 8, 14), m);
      bic.position.set(side * 0.398, 0.90, 0.036);
      bic.rotation.z = side * 0.13;
      g.add(bic);
    });
    register('biceps_brachii', g, 'muscular', [0.36, 0, 0.28]);
  }

  // --- Triceps Brachii ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xab3737);
    [-1, 1].forEach((side) => {
      const tri = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.23, 8, 14), m);
      tri.position.set(side * 0.40, 0.91, -0.04);
      tri.rotation.z = side * 0.13;
      g.add(tri);
    });
    register('triceps_brachii', g, 'muscular', [0.36, 0, -0.28]);
  }

  // --- Rectus Abdominis & Obliques ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xc44848);
    // 6-pack segmented rectus abdominis
    [-0.048, 0.048].forEach((x) => {
      [0.78, 0.66, 0.54, 0.41].forEach((y, idx) => {
        const seg = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), m);
        seg.scale.set(0.95, idx === 3 ? 1.45 : 1.15, 0.42);
        seg.position.set(x, y, 0.158 - idx * 0.008);
        g.add(seg);
      });
    });
    // External Obliques
    [-1, 1].forEach((side) => {
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.42, 14), m);
      ob.scale.set(0.55, 1.0, 1.35);
      ob.position.set(side * 0.165, 0.58, 0.05);
      ob.rotation.y = side * -0.35;
      g.add(ob);
    });
    register('rectus_abdominis', g, 'muscular', [0, -0.02, 0.58]);
  }

  // --- Thoracic Diaphragm (Dome separating thorax & abdomen) ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xd45d5d);
    m.side = THREE.DoubleSide;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), m);
    dome.scale.set(1.12, 0.52, 0.78);
    dome.position.set(0, 0.785, 0.015);
    diaphragmMesh = dome;
    g.add(dome);
    register('diaphragm', g, 'muscular', [0, 0.0, 0.4]);
  }

  // --- Quadriceps Femoris ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xc94242);
    [-1, 1].forEach((side) => {
      const rectFem = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.44, 8, 16), m);
      rectFem.position.set(side * 0.17, -0.18, 0.052);
      rectFem.rotation.z = side * -0.07;

      const vastLat = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 8, 14), m);
      vastLat.position.set(side * 0.215, -0.20, 0.012);
      vastLat.rotation.z = side * -0.07;

      g.add(rectFem, vastLat);
    });
    register('quadriceps', g, 'muscular', [0, -0.16, 0.48]);
  }

  // --- Hamstrings & Gluteus Maximus ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xae3838);
    [-1, 1].forEach((side) => {
      const glute = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 14), m);
      glute.scale.set(1.0, 1.05, 0.85);
      glute.position.set(side * 0.125, 0.16, -0.095);

      const ham = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.44, 8, 14), m);
      ham.position.set(side * 0.17, -0.21, -0.052);
      ham.rotation.z = side * -0.07;

      g.add(glute, ham);
    });
    register('hamstrings', g, 'muscular', [0, -0.16, -0.52]);
  }

  // --- Gastrocnemius & Soleus (Calves) ---
  {
    const g = new THREE.Group();
    const m = muscleMat(0xbe3f3f);
    [-1, 1].forEach((side) => {
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.24, 8, 14), m);
      calf.position.set(side * 0.15, -0.82, -0.052);
      g.add(calf);
    });
    register('gastrocnemius', g, 'muscular', [0, -0.26, -0.45]);
  }

  // =========================================================================
  // 8. INTEGUMENTARY SYSTEM (Translucent Anatomical Body Shell)
  // =========================================================================
  {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6baa0,
      roughness: 0.35,
      metalness: 0.02,
      transmission: 0.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    // Head & Neck
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 28, 22), skinMat);
    head.scale.set(0.92, 1.1, 1.02);
    head.position.set(0, 1.59, 0.01);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.16, 18), skinMat);
    neck.position.set(0, 1.37, 0.0);

    // Sculpted Torso (Lathe profile)
    const torsoPts = [
      new THREE.Vector2(0.24, 0.0), // hips
      new THREE.Vector2(0.21, 0.26), // waist
      new THREE.Vector2(0.25, 0.56), // ribcage
      new THREE.Vector2(0.32, 0.86), // chest/shoulders
      new THREE.Vector2(0.24, 1.03), // trapezius taper
      new THREE.Vector2(0.09, 1.12), // neck base
    ];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 28), skinMat);
    torso.scale.set(1.06, 1.0, 0.68);
    torso.position.set(0, 0.18, 0.015);

    // Arms & Legs shells
    g.add(head, neck, torso);
    [-1, 1].forEach((side) => {
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.42, 8, 16), skinMat);
      upperArm.position.set(side * 0.39, 0.92, 0.0);
      upperArm.rotation.z = side * 0.13;

      const lowerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.40, 8, 16), skinMat);
      lowerArm.position.set(side * 0.465, 0.43, 0.025);
      lowerArm.rotation.z = side * 0.13;

      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.54, 10, 18), skinMat);
      thigh.position.set(side * 0.175, -0.20, 0.005);
      thigh.rotation.z = side * -0.07;

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.54, 10, 18), skinMat);
      shin.position.set(side * 0.15, -0.90, -0.005);

      g.add(upperArm, lowerArm, thigh, shin);
    });

    register('skin_shell', g, 'skin', [0, 0.04, 0.85]);
  }

  // Animation updater for subtle live physiology inside the Full Body Explorer
  const update = (time) => {
    // 1. Heartbeat (~72 BPM -> 1.2 Hz with double-peak lub-dub)
    if (heartMeshGroup) {
      const beatPhase = (time * 1.2) % 1.0;
      const lub = Math.exp(-Math.pow((beatPhase - 0.15) / 0.07, 2)) * 0.085;
      const dub = Math.exp(-Math.pow((beatPhase - 0.34) / 0.06, 2)) * 0.045;
      const s = 1.0 + lub + dub;
      heartMeshGroup.scale.set(s, s * 0.99, s);
    }

    // 2. Gentle breathing (~14 breaths/min)
    const breath = (Math.sin(time * 1.45) + 1) * 0.5; // 0..1
    if (lungsGroup) {
      lungsGroup.scale.set(1 + breath * 0.055, 1 + breath * 0.035, 1 + breath * 0.07);
    }
    if (diaphragmMesh) {
      diaphragmMesh.position.y = 0.785 - breath * 0.032;
      diaphragmMesh.scale.y = 0.52 - breath * 0.11;
    }

    // 3. Flowing blood dots in body vessels
    for (let i = 0; i < bodyBloodParticles.length; i++) {
      const p = bodyBloodParticles[i];
      p.t = (p.t + p.speed * 0.016) % 1.0;
      p.curve.getPointAt(p.t, p.mesh.position);
    }
  };

  return {
    root,
    layerGroups,
    structures,
    update,
    defaultCamera: { pos: [0.3, 0.65, 3.65], target: [0, 0.35, 0] },
  };
}
