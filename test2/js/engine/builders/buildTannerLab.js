import * as THREE from 'three';
import { makeClinicalPin } from '../labels.js?v=12';

/**
 * TAB 7: TANNER STAGING (SMR G1–G5) & INTERACTIVE 3D PRADER ORCHIDOMETER LAB (NHS / BSPED)
 * Strictly clinical pediatric endocrinology & urology training tool:
 *  - Authentic 12-bead 3D Prader Orchidometer (1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25 mL)
 *    color-coded by clinical zone: Pre-pubertal G1 (1–3 mL), Pubertal G2–G4 (4–12 mL), Adult G5 (15–25 mL)
 *  - Animated 3D HPG Endocrine Axis Pathway above the orchidometer (Hypothalamus GnRH -> Pituitary LH/FSH -> Testosterone)
 *  - Zero minor anatomical depictions — 100% medical-school clinical endocrinology hardware & physiology!
 */
export function buildTannerLab({ onSelect, onStagePick }) {
  const root = new THREE.Group();
  root.name = 'TannerLabRoot';

  const BEADS = [
    { vol: 1, stage: 1, zone: 'pre', color: 0xfacc15, label: '1 mL · Pre-Pubertal (G1)' },
    { vol: 2, stage: 1, zone: 'pre', color: 0xfacc15, label: '2 mL · Pre-Pubertal (G1)' },
    { vol: 3, stage: 1, zone: 'pre', color: 0xfde047, label: '3 mL · Late Pre-Pubertal (G1)' },
    { vol: 4, stage: 2, zone: 'pub', color: 0xf97316, label: '4 mL · Puberty Onset Threshold! (G2)' },
    { vol: 5, stage: 2, zone: 'pub', color: 0xf97316, label: '5 mL · Early Puberty (G2)' },
    { vol: 6, stage: 2, zone: 'pub', color: 0xfb923c, label: '6 mL · Early Puberty (G2)' },
    { vol: 8, stage: 3, zone: 'pub', color: 0xea580c, label: '8 mL · Mid-Puberty (G3)' },
    { vol: 10, stage: 3, zone: 'pub', color: 0xea580c, label: '10 mL · Mid-Puberty (G3)' },
    { vol: 12, stage: 4, zone: 'pub', color: 0xd97706, label: '12 mL · Late Puberty / PHV (G4)' },
    { vol: 15, stage: 5, zone: 'adult', color: 0x0284c7, label: '15 mL · Mature Adult (G5)' },
    { vol: 20, stage: 5, zone: 'adult', color: 0x0369a1, label: '20 mL · Mature Adult (G5)' },
    { vol: 25, stage: 5, zone: 'adult', color: 0x0f766e, label: '25 mL · Mature Adult Upper (G5)' },
  ];

  const state = {
    tannerStage: 2, // 1..5 (default = 2 highlighting the critical >=4 mL puberty onset threshold!)
    activeVol: 4,
  };

  // Helper: crisp canvas label texture stamped directly on each Prader bead (e.g. "4 mL")
  function makeBeadTexture(vol, hexColor) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const col = new THREE.Color(hexColor);
    ctx.fillStyle = `#${col.getHexString()}`;
    ctx.fillRect(0, 0, 256, 128);

    // Subtle specular medical-polymer sheen gradient
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    g.addColorStop(1, 'rgba(15,23,42,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);

    ctx.fillStyle = '#0f172a';
    if (vol >= 15) ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Stamp on both front & back longitudes so readable from front & rear
    ctx.fillText(`${vol}`, 64, 64);
    ctx.fillText(`${vol}`, 192, 64);

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // =========================================================================
  // 1. 12-BEAD 3D PRADER ORCHIDOMETER ARC (Graduated 1 mL -> 25 mL on Clinical Cord)
  // =========================================================================
  const orchGroup = new THREE.Group();
  orchGroup.position.set(0, -0.26, 0);
  root.add(orchGroup);

  const cordPts = [];
  const beadEntries = [];

  // Progressive anatomical spacing proportional to each bead's actual ovoid width
  // so small 1-3 mL beads sit authentically close while large 15-25 mL beads never touch!
  const beadRxList = BEADS.map((b) => 0.088 * Math.cbrt(b.vol) * 0.76);
  const gapBetween = 0.072;
  const xRaw = [];
  let cursor = 0;
  BEADS.forEach((_, idx) => {
    if (idx === 0) {
      xRaw.push(0);
    } else {
      cursor += beadRxList[idx - 1] + beadRxList[idx] + gapBetween;
      xRaw.push(cursor);
    }
  });
  const xCenter = (xRaw[0] - beadRxList[0] + xRaw[xRaw.length - 1] + beadRxList[beadRxList.length - 1]) * 0.5;

  BEADS.forEach((b, idx) => {
    const f = idx / (BEADS.length - 1); // 0..1 across gentle U-arc
    const x = xRaw[idx] - xCenter;
    const y = Math.pow(f * 2 - 1, 2) * 0.44 - 0.16;
    const z = Math.sin(f * Math.PI) * 0.22;
    cordPts.push(new THREE.Vector3(x, y, z));

    // Real geometric volume scaling: radius proportional to cube-root(volume)!
    const rBase = 0.088 * Math.cbrt(b.vol);
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: makeBeadTexture(b.vol, b.color),
      roughness: 0.24,
      clearcoat: 0.48,
      clearcoatRoughness: 0.18,
      emissive: new THREE.Color(b.color),
      emissiveIntensity: 0.0,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(rBase, 32, 24), mat);
    mesh.scale.set(0.76, 1.24, 0.76); // Authentic ovoid testicular ellipsoid proportion!
    mesh.position.set(x, y, z);
    mesh.userData.anatomyLabel = `Prader Orchidometer ${b.label} — Click to Inspect Tanner G${b.stage}`;
    mesh.userData.structKey = `tanner_g${b.stage}`;
    mesh.userData.tannerStage = b.stage;
    mesh.userData.beadVol = b.vol;

    // Highlight halo ring around active Tanner stage beads
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rBase * 1.18, 0.014, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.0 })
    );
    ring.scale.set(0.82, 1.16, 1);
    ring.position.set(x, y, z);

    orchGroup.add(mesh, ring);
    beadEntries.push({ data: b, mesh, mat, ring, basePos: new THREE.Vector3(x, y, z), rBase });
  });

  // Clinical woven cord threading cleanly through all 12 Prader beads!
  const cordCurve = new THREE.CatmullRomCurve3(cordPts);
  const cordMesh = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 64, 0.016, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
  );
  orchGroup.add(cordMesh);

  // =========================================================================
  // 2. SCHEMATIC 3D HPG ENDOCRINE AXIS ABOVE ORCHIDOMETER (GnRH -> LH/FSH -> Testosterone!)
  // =========================================================================
  const hpgGroup = new THREE.Group();
  hpgGroup.position.set(0, 0.96, -0.10);
  root.add(hpgGroup);

  const nodeHypo = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x7c3aed, roughness: 0.28, clearcoat: 0.35 })
  );
  nodeHypo.position.set(-1.02, 0.08, 0);
  nodeHypo.userData.anatomyLabel = 'Hypothalamus — Pulsatile GnRH Release (Triggers Puberty Onset)';
  nodeHypo.userData.structKey = 'tanner_hpg';

  const nodePit = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.28, clearcoat: 0.35 })
  );
  nodePit.position.set(0.0, 0.08, 0);
  nodePit.userData.anatomyLabel = 'Anterior Pituitary — Secretes LH (Leydig → Testosterone) & FSH (Sertoli → Spermatogenesis)';
  nodePit.userData.structKey = 'tanner_hpg';

  const nodeGonad = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.28, clearcoat: 0.35 })
  );
  nodeGonad.position.set(1.02, 0.08, 0);
  nodeGonad.userData.anatomyLabel = 'Testicular Leydig & Sertoli Response (Testosterone ↑ 10–20×, Inhibin B & Seminiferous Growth)';
  nodeGonad.userData.structKey = 'testis';

  const tube1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.84, 12),
    new THREE.MeshStandardMaterial({ color: 0xa78bfa, roughness: 0.35 })
  );
  tube1.rotation.z = Math.PI / 2;
  tube1.position.set(-0.51, 0.08, 0);

  const tube2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.84, 12),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })
  );
  tube2.rotation.z = Math.PI / 2;
  tube2.position.set(0.51, 0.08, 0);

  // Animated hormone pulse spheres traveling along GnRH & LH/FSH pathways (frequency scales with Tanner Stage!)
  const hormonePulses = [];
  const pGeo = new THREE.SphereGeometry(0.042, 12, 12);
  const gnrhMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const lhMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 6; i++) {
    const isGnrh = i < 3;
    const pm = new THREE.Mesh(pGeo, isGnrh ? gnrhMat : lhMat);
    hpgGroup.add(pm);
    hormonePulses.push({ mesh: pm, isGnrh, phase: (i % 3) / 3 });
  }

  hpgGroup.add(nodeHypo, nodePit, nodeGonad, tube1, tube2);

  // =========================================================================
  // 3. CLEAN CLINICAL PINS
  // =========================================================================
  const addPin = (text, labelPos, anchorPos, color, key) => {
    const p = makeClinicalPin(text, { color, key, anchor: anchorPos, onClick: (k) => onSelect?.(k) });
    p.position.set(...labelPos);
    root.add(p);
    return p;
  };

  const b1 = beadEntries[1].basePos; // 2 mL (G1 center)
  const b4 = beadEntries[3].basePos; // 4 mL (G2 puberty threshold!)
  const b20 = beadEntries[10].basePos; // 20 mL (G5 adult center)

  addPin('Hypothalamus (Pulsatile GnRH)', [-1.28, 1.54, 0.08], [-1.02, 1.04, -0.06], '#7c3aed', 'tanner_hpg');
  addPin('Anterior Pituitary (LH & FSH)', [0.02, 1.94, 0.08], [0.0, 1.04, -0.06], '#0284c7', 'tanner_hpg');
  addPin('Leydig (Testosterone) & Sertoli', [1.28, 1.54, 0.08], [1.02, 1.04, -0.06], '#0f766e', 'testis');

  addPin('Pre-Pubertal G1 (1–3 mL)', [b1.x - 0.12, -1.02, 0.16], [b1.x, b1.y - 0.26, b1.z], '#ca8a04', 'testis');
  addPin('≥ 4 mL Puberty Threshold (G2–G4)', [b4.x + 0.25, -1.16, 0.24], [b4.x, b4.y - 0.26, b4.z], '#ea580c', 'testis');
  addPin('Mature Adult G5 (15–25 mL)', [b20.x - 0.10, -1.04, 0.22], [b20.x, b20.y - 0.26, b20.z], '#0369a1', 'testis');

  function syncStage() {
    const st = state.tannerStage;
    beadEntries.forEach((b) => {
      const active = b.data.stage === st;
      b.mat.emissiveIntensity = active ? 0.32 : 0.02;
      b.ring.material.opacity = active ? 0.85 : 0.0;
      const lift = active ? 0.14 : 0.0;
      b.mesh.position.set(b.basePos.x, b.basePos.y + lift, b.basePos.z + (active ? 0.10 : 0));
      b.ring.position.copy(b.mesh.position);
      const scaleMult = active ? 1.12 : 0.94;
      b.mesh.scale.set(0.76 * scaleMult, 1.24 * scaleMult, 0.76 * scaleMult);
    });
    // Gonad response node swells progressively G1 -> G5!
    const gScale = 0.65 + (st - 1) * 0.20;
    nodeGonad.scale.setScalar(gScale);
  }

  syncStage();

  return {
    root,
    state,
    defaultCamera: { pos: [0.18, 0.34, 8.25], target: [0.18, 0.14, 0.0] },
    presets: {
      orchidometer_front: { pos: [0.18, 0.34, 8.25], target: [0.18, 0.14, 0.0] },
      threshold_zoom: { pos: [b4.x + 0.12, -0.02, 2.85], target: [b4.x + 0.12, -0.22, 0.16] },
      hpg_axis: { pos: [0.10, 1.08, 4.65], target: [0.10, 0.98, 0.0] },
    },
    setStage(st) {
      state.tannerStage = THREE.MathUtils.clamp(Math.round(Number(st) || 1), 1, 5);
      const match = BEADS.find((b) => b.stage === state.tannerStage);
      if (match) state.activeVol = match.vol;
      syncStage();
      onStagePick?.(state.tannerStage);
    },
    update(dt, elapsed) {
      // HPG hormonal pulse rate increases progressively from quiescent G1 -> active G2–G5!
      const speed = 0.20 + (state.tannerStage - 1) * 0.26;
      hormonePulses.forEach((p) => {
        p.phase = (p.phase + dt * speed) % 1;
        const x0 = p.isGnrh ? -0.88 : 0.12;
        const x1 = p.isGnrh ? -0.12 : 0.88;
        p.mesh.position.set(THREE.MathUtils.lerp(x0, x1, p.phase), 0.08, 0.05);
        const s = (0.55 + state.tannerStage * 0.12) * Math.sin(p.phase * Math.PI);
        p.mesh.scale.setScalar(Math.max(0.15, s));
      });
    },
  };
}
