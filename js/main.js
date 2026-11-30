import { AnatomyEngine } from './engine/AnatomyEngine.js';
import { NIH_ORGANS, NIH_ORGAN_LIST, NIH_SYSTEMS, OSCE_QUESTIONS } from './data/nihCatalog.js';

// === DOM ===
const viewport = document.getElementById('viewport');
const hoverTooltip = document.getElementById('hoverTooltip');
const loadPill = document.getElementById('loadPill');
const loadText = document.getElementById('loadText');
const modeTabs = document.getElementById('modeTabs');
const leftPanel = document.getElementById('leftPanel');
const rightPanel = document.getElementById('rightPanel');
const rightPanelTitle = document.getElementById('rightPanelTitle');
const rightPanelBody = document.getElementById('rightPanelBody');
const systemList = document.getElementById('systemList');
const bottomDock = document.getElementById('bottomDock');
const themeToggleBtn = document.getElementById('themeToggleBtn');

// Quiz DOM
const quizBanner = document.getElementById('quizBanner');
const quizProgress = document.getElementById('quizProgress');
const quizScoreEl = document.getElementById('quizScore');
const quizPrompt = document.getElementById('quizPrompt');
const quizFeedback = document.getElementById('quizFeedback');

// State
let currentMode = 'atlas';
let isDark = false;
let quizIndex = 0;
let quizScore = 0;
let quizStreak = 0;
let quizAnswered = false;

const surgicalState = { method: 'forceps_guided', stage: 2 };
const skinHandState = { subMode: 'skin_histology', carpalReleased: false };
const bloodState = { bpm: 72, cutaway: false, playing: true };
const physioState = { sub: 'muscle', flexionDeg: 45, autoAnimate: true, showVectors: true, chemSub: 'gas_exchange' };

// === INIT MASTER 3D ENGINE ===
const engine = new AnatomyEngine(viewport, {
  onLoadProgress: ({ loaded, total, currentName }) => {
    if (total === 0) return;
    if (loaded >= total) {
      loadText.textContent = `✓ Loaded ${loaded} NIH Visible Human 3D organs from cloud`;
      setTimeout(() => loadPill.classList.add('done'), 1400);
    } else {
      loadPill.classList.remove('done');
      loadText.textContent = `Streaming NIH 3D Cloud (${loaded}/${total}): ${currentName}`;
    }
  },
  onSelect: (organId, submeshName) => {
    if (currentMode === 'atlas') renderAtlasInspector(organId, submeshName);
  },
  onHover: (hit, x, y) => {
    if (currentMode === 'quiz' || !hit) {
      hoverTooltip.style.display = 'none';
      return;
    }
    const meta = NIH_ORGANS[hit.organId];
    if (!meta) return;
    const label = hit.submeshName && hit.submeshName !== meta.name ? `${meta.name} — ${hit.submeshName}` : meta.name;
    hoverTooltip.textContent = label;
    hoverTooltip.style.left = `${x + 14}px`;
    hoverTooltip.style.top = `${y - 12}px`;
    hoverTooltip.style.display = 'block';
  },
  onQuizClick: (organId) => handleOsceAnswer(organId),
  onTelemetry: (mode, data) => updateTelemetry(mode, data),
});

// === THEME TOGGLE (Light Clinical Studio <-> Dark Surgical Mode) ===
themeToggleBtn.addEventListener('click', () => {
  isDark = !isDark;
  document.body.classList.toggle('dark-mode', isDark);
  themeToggleBtn.textContent = isDark ? '☀️ Light' : '🌙 Dark';
  engine.setTheme(isDark ? 'dark' : 'light');
});

// === SYSTEM TOGGLES ===
function renderSystemList() {
  systemList.innerHTML = '';
  NIH_SYSTEMS.forEach((sys) => {
    const checked = engine.atlasMod.state.systemVisible[sys.id];
    const row = document.createElement('div');
    row.className = 'layer-row';
    row.innerHTML = `
      <div class="layer-top">
        <label class="layer-name-wrap">
          <span class="layer-dot" style="background:${sys.color}"></span>
          <span>${sys.name}</span>
        </label>
        <input type="checkbox" class="layer-toggle" data-sys="${sys.id}" ${checked ? 'checked' : ''} />
      </div>
    `;
    systemList.appendChild(row);
  });

  systemList.querySelectorAll('[data-sys]').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      engine.atlasMod.setSystemVisible(e.target.dataset.sys, e.target.checked);
    });
  });
}

// === MALE / FEMALE SWITCH ===
document.getElementById('sexSwitch').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-sex]');
  if (!btn) return;
  document.querySelectorAll('#sexSwitch .chip-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  engine.atlasMod.setSex(btn.dataset.sex);
  renderAtlasInspector(null);
});

// === 3D SURGICAL SLICING PLANES ===
const bindSlice = (axis, toggleId, rangeId) => {
  const t = document.getElementById(toggleId);
  const r = document.getElementById(rangeId);
  t.addEventListener('change', () => engine.atlasMod.setSlice(axis, t.checked, parseFloat(r.value)));
  r.addEventListener('input', () => {
    if (!t.checked) t.checked = true;
    engine.atlasMod.setSlice(axis, true, parseFloat(r.value));
  });
};
bindSlice('axial', 'sliceAxialToggle', 'sliceAxialRange');
bindSlice('sagittal', 'sliceSagToggle', 'sliceSagRange');
bindSlice('coronal', 'sliceCorToggle', 'sliceCorRange');

// === EXPLODE, X-RAY, ON-DEMAND HD LAYERS, CAMERA ===
const explodeSlider = document.getElementById('explodeSlider');
const explodeVal = document.getElementById('explodeVal');
explodeSlider.addEventListener('input', () => {
  const v = parseFloat(explodeSlider.value);
  engine.atlasMod.setExplode(v);
  explodeVal.textContent = `${Math.round(v * 100)}%`;
});

const xrayBtn = document.getElementById('xrayBtn');
xrayBtn.addEventListener('click', () => {
  const next = !engine.atlasMod.state.xray;
  xrayBtn.classList.toggle('active', next);
  engine.atlasMod.setXray(next);
});

document.getElementById('loadVascBtn').addEventListener('click', (e) => {
  e.target.classList.add('active');
  engine.atlasMod.loadOrgan('blood_vasculature', true);
  renderSystemList();
});

document.getElementById('loadSkinBtn').addEventListener('click', (e) => {
  const next = !engine.atlasMod.state.systemVisible.integumentary;
  e.target.classList.toggle('active', next);
  engine.atlasMod.setSystemVisible('integumentary', next);
  renderSystemList();
});

document.getElementById('cameraPresets').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cam]');
  if (btn) engine.setCameraPreset(btn.dataset.cam);
});

document.getElementById('resetAtlasBtn').addEventListener('click', () => {
  engine.atlasMod.resetAll();
  explodeSlider.value = 0;
  explodeVal.textContent = '0%';
  xrayBtn.classList.remove('active');
  ['sliceAxialToggle', 'sliceSagToggle', 'sliceCorToggle'].forEach((id) => (document.getElementById(id).checked = false));
  renderSystemList();
  engine.selectOrgan(null);
  engine.setCameraPreset('front');
});

// =========================================================================
// RIGHT PANEL RENDERERS
// =========================================================================
function renderAtlasInspector(organId, submeshName = null) {
  rightPanelTitle.textContent = '📋 Clinical & Surgical Inspector';

  if (!organId || !NIH_ORGANS[organId]) {
    const sex = engine.atlasMod.state.sex;
    const quickList = NIH_ORGAN_LIST.filter((o) => o.sex === 'both' || o.sex === sex);
    rightPanelBody.innerHTML = `
      <div class="info-box clinical-box">
        <h4>🏥 Real NIH Visible Human 3D Atlas (${sex === 'male' ? 'Male' : 'Female'})</h4>
        <p>Click any 3D organ to identify anatomical sub-structures, surgical landmarks, and OSCE exam pearls. Use the <strong>Slicing Planes</strong> on the left to cut CT-style cross-sections!</p>
      </div>
      <div class="section-label">Quick Explore Organs (Click to Zoom)</div>
      <div class="organ-card-list">
        ${quickList
          .map(
            (o) => `
          <div class="organ-card" data-jump="${o.id}">
            <div>
              <div class="organ-card-title">${o.name}</div>
              <div class="organ-card-sub">${o.latin} · ${o.system}</div>
            </div>
            <span style="color:var(--accent);font-weight:700;">→</span>
          </div>`
          )
          .join('')}
      </div>
      <div class="info-box mnemonic-box" style="margin-top:10px;">
        <h4>🎓 Educational Purpose Only</h4>
        <p>3D Reference Organs streamed live from the U.S. National Institutes of Health Human Reference Atlas (CC-BY 4.0) — 0 MB stored on your laptop.</p>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-jump]').forEach((card) => {
      card.addEventListener('click', () => {
        engine.selectOrgan(card.dataset.jump, null, true);
      });
    });
    return;
  }

  const o = NIH_ORGANS[organId];
  const isIso = engine.atlasMod.state.isolatedOrgan === organId;

  rightPanelBody.innerHTML = `
    <span class="badge">${o.system.toUpperCase()} · NIH VISIBLE HUMAN 3D</span>
    <div class="inspect-title">${o.name}</div>
    <div class="inspect-latin">${o.latin}</div>
    ${submeshName ? `<div class="submesh-badge">Selected Sub-Structure: ${submeshName}</div>` : ''}
    <p class="inspect-summary">${o.summary}</p>

    <div class="action-row">
      <button class="btn" id="btnPeelOrgan">🙈 Hide / Peel</button>
      <button class="btn ${isIso ? 'btn-primary' : ''}" id="btnIsoOrgan">${isIso ? '↩ Show All' : '🔍 Isolate'}</button>
      <button class="btn" id="btnZoomOrgan">🎯 Zoom</button>
    </div>

    <div class="info-box">
      <h4>🔪 Surgical Landmarks &amp; Operative Anatomy</h4>
      <ul>${o.surgicalLandmarks.map((l) => `<li>${l}</li>`).join('')}</ul>
    </div>

    <div class="info-box clinical-box">
      <h4>🩺 Hospital Clinical Pearl</h4>
      <p>${o.clinicalPearl}</p>
    </div>

    <div class="info-box mnemonic-box">
      <h4>💡 Medical Exam Mnemonic</h4>
      <p>${o.mnemonic}</p>
    </div>
  `;

  document.getElementById('btnPeelOrgan').addEventListener('click', () => {
    engine.atlasMod.hideOrgan(organId);
    engine.selectOrgan(null);
  });
  document.getElementById('btnIsoOrgan').addEventListener('click', () => {
    engine.atlasMod.isolateOrgan(organId);
    renderAtlasInspector(organId, submeshName);
  });
  document.getElementById('btnZoomOrgan').addEventListener('click', () => {
    engine.focusOrgan(organId);
  });
}

function renderSurgicalCircumcisionGuide() {
  rightPanelTitle.textContent = '🔪 Surgical Skills: Circumcision';
  const methodGuides = {
    forceps_guided: {
      title: '01 · Forceps-Guided Method (WHO Standard)',
      steps: [
        'Retract prepuce fully, break preputial adhesions, and clean smegma with Chlorhexidine / Povidone-iodine.',
        'Mark circumcision line along the coronal sulcus with a sterile skin marker.',
        'Apply gentle distal traction with artery forceps while palpating the glans to ensure it sits safely proximal.',
        'Clamp straight Kocher/artery forceps across the foreskin at a slight oblique angle (parallel to corona to preserve ventral frenulum).',
        'Excise excess foreskin flush along the distal side of the forceps using a #11/#15 scalpel, achieve hemostasis, and close with interrupted 4-0 Vicryl Rapide.',
      ],
      instruments: 'Sterile surgical drape, Chlorhexidine, 1% plain Lidocaine syringe, 2× Mosquito artery forceps, 1× Straight Kocher clamp, #15 Scalpel, Bipolar cautery, Needle holder & 4-0 absorbable sutures.',
    },
    sleeve_resection: {
      title: '02 · Sleeve Resection Method (Precision Technique)',
      steps: [
        'Mark two circumferential incision lines: outer skin line at coronal level and inner mucosal line ~5–10 mm proximal to the corona.',
        'Incise the outer skin layer down to Buck\'s fascia (preserving superficial dorsal vessels where possible).',
        'Retract foreskin and incise the inner mucosal cuff circumferentially.',
        'Dissect and excise the intervening cylinder ("sleeve") of prepuce under direct vision — minimal risk to glans.',
        'Achieve meticulous hemostasis (especially frenular artery at 6 o\'clock) and approximate outer skin to mucosal cuff with 4-0 absorbable sutures.',
      ],
      instruments: 'Skin marker, #15 surgical scalpel, Iris/Metzenbaum fine scissors, Adson toothed forceps, Mosquito hemostats, Bipolar diathermy, 4-0 Vicryl Rapide.',
    },
    dorsal_slit: {
      title: '03 · Dorsal Slit Method (Preferred in Phimosis)',
      steps: [
        'Clamp two mosquito artery forceps on the preputial opening at 10 o\'clock and 2 o\'clock.',
        'Insert the blunt blade of straight surgical scissors between the glans and dorsal prepuce at 12 o\'clock (verify NOT inside the urethral meatus!).',
        'Crush briefly then incise along the 12 o\'clock dorsal midline stopping ~5 mm proximal to the corona.',
        'Retract the split flaps to inspect the glans fully, then trim the left & right preputial flaps circumferentially leaving a 5 mm mucosal cuff.',
        'Control bleeders (frenular artery) and suture skin edge to mucosal cuff with absorbable interrupted stitches.',
      ],
      instruments: '2× Mosquito artery forceps, Straight Mayo/Metzenbaum scissors, Tissue forceps, Bipolar cautery, 4-0 absorbable sutures & sterile petrolatum gauze.',
    },
    plastibell: {
      title: '04 · Plastibell Ring Clamp Technique (Figs 1–4)',
      steps: [
        'Fig 1–2: Clean, anesthetize, separate adhesions, and perform a small dorsal slit so the correctly sized translucent Plastibell cone seats snugly over the glans.',
        'Fig 3: Pull the foreskin over the Plastibell dome and tie a non-absorbable braided silk ligature tightly inside the circular groove of the bell.',
        'Trim excess foreskin distal to the ligature and snap off the plastic handle — zero stitches required!',
        'Fig 4 (Healing): The ligated tissue undergoes dry ischemic necrosis; both the ring and dried rim fall off spontaneously in 7–10 days leaving a clean healed corona.',
      ],
      instruments: 'Sized sterile Plastibell kit (1.1–1.7 cm), Braided silk ligature, 2× Mosquito hemostats, Straight surgical scissors, Sterile gauze.',
    },
    stapler_zsr: {
      title: '05 · Disposable Circular Stapler (ZSR — Malaysian Standard)',
      steps: [
        'Measure glans diameter with sizing ring and select matching sterile stapler size.',
        'Insert the metallic Inner Bell beneath the foreskin to completely shield the glans, and secure foreskin onto the bell rod.',
        'Seat the Outer Bell / Host Shell over the stem and rotate the bottom Adjusting Knob clockwise until snugly aligned.',
        'Remove the Red Safety Cap and firmly squeeze the twin ergonomic Handles (click "⚡ Fire Stapler" below!) — the internal Circular Blade excises the foreskin AND fires titanium micro-staples over a protective silicone ring simultaneously in < 30 seconds!',
      ],
      instruments: 'Labeled 3D Parts: Inner & Outer Bell (glans shield), Circular Blade, Stapling Mechanism (titanium micro-staples), Red Protective Cap, Host Shell/Body, Twin Handles, Adjusting Knob.',
    },
  };

  const m = methodGuides[surgicalState.method];

  rightPanelBody.innerHTML = `
    <span class="badge">UNIVERSITY SURGICAL SKILLS · EDUCATIONAL ONLY</span>
    <div class="inspect-title" style="font-size:16px;margin-bottom:6px;">${m.title}</div>

    <div class="info-box warn-box">
      <h4>⚠️ Critical Hospital Exam Rule — Anesthesia (DPNB)</h4>
      <p>Dorsal Penile Nerve Block is injected at <strong>10 o'clock &amp; 2 o'clock</strong> at the base using <strong>PLAIN 1% Lidocaine (WITHOUT Adrenaline/Epinephrine!)</strong>. Never use adrenaline on end-artery structures (penis, fingers, toes, nose, ears) due to ischemia/necrosis risk!</p>
    </div>

    <div class="info-box">
      <h4>📋 Operative Steps</h4>
      <ul>${m.steps.map((s) => `<li>${s}</li>`).join('')}</ul>
    </div>

    <div class="info-box clinical-box">
      <h4>🛠️ Sterile Instrument Tray / Device Anatomy</h4>
      <p>${m.instruments}</p>
    </div>

    <div class="info-box">
      <h4>🔄 Clinical Comparison: Before vs. After</h4>
      <table class="comp-table">
        <thead><tr><th>Clinical Aspect</th><th>Pre-Op (Intact)</th><th>Post-Op (Healed)</th></tr></thead>
        <tbody>
          <tr><td><strong>Anatomy</strong></td><td>Double-layered prepuce covers glans</td><td>Prepuce excised; 5 mm mucosal cuff healed behind corona</td></tr>
          <tr><td><strong>Key Vessels</strong></td><td>Superficial dorsal vein &amp; frenular artery (6 o'clock)</td><td>Frenular hemostasis secured (most common bleed site!)</td></tr>
          <tr><td><strong>Indications</strong></td><td>Phimosis, paraphimosis, recurrent balanoposthitis, cultural/religious</td><td>Eliminates phimosis; reduces UTI &amp; STI transmission risk</td></tr>
          <tr><td><strong>Recovery</strong></td><td>—</td><td>7–14 days healing; Vicryl Rapide dissolves spontaneously</td></tr>
        </tbody>
      </table>
    </div>
  `;
}

function renderSkinHandGuide() {
  if (skinHandState.subMode === 'skin_histology') {
    rightPanelTitle.textContent = '🔬 Skin Histology & Burn Depth';
    rightPanelBody.innerHTML = `
      <span class="badge">INTEGUMENTARY MICRO-ANATOMY</span>
      <p class="inspect-summary">3D histological cross-section essential for surgical incision planning, suturing layers, and clinical burn depth assessment.</p>

      <div class="info-box">
        <h4>Anatomical Structures Shown in 3D</h4>
        <ul>
          <li><strong>Epidermis (Top beige):</strong> Stratified squamous keratinized epithelium; contains sweat gland pores.</li>
          <li><strong>Dermis (Middle pink):</strong> Dense irregular collagen carrying <strong>Hair Follicles</strong>, <strong>Arrector Pili muscle</strong> (goosebumps), <strong>Sebaceous (oil) glands</strong>, coiled <strong>Eccrine sweat glands</strong>, &amp; <strong>Cutaneous vascular plexus</strong> (red/blue).</li>
          <li><strong>Hypodermis (Bottom yellow):</strong> Lobulated <strong>Adipose tissue</strong>, deep sensory nerves, and onion-like <strong>Pacinian corpuscles</strong> (deep pressure &amp; vibration receptors).</li>
        </ul>
      </div>

      <div class="info-box clinical-box">
        <h4>🔥 Surgical Burn Classification (OSCE Must-Know!)</h4>
        <ul>
          <li><strong>1st Degree (Superficial):</strong> Epidermis only — red, painful, no blisters.</li>
          <li><strong>2nd Degree (Partial Thickness):</strong> Epidermis + Dermis — blisters, very painful, blanches on pressure.</li>
          <li><strong>3rd Degree (Full Thickness):</strong> Extends into Hypodermis — painless/leathery (nerve endings destroyed!), requires skin grafting.</li>
        </ul>
      </div>
    `;
  } else {
    rightPanelTitle.textContent = '✋ Hand Surgery & Carpal Tunnel';
    rightPanelBody.innerHTML = `
      <span class="badge">PALMAR SURGICAL ANATOMY</span>
      <p class="inspect-summary">Palmar view of the right hand and wrist showing the <strong>Carpal Tunnel</strong> — click <strong>"🔪 Release Carpal Ligament"</strong> below to simulate Carpal Tunnel Release surgery!</p>

      <div class="info-box">
        <h4>Key Surgical Structures in 3D</h4>
        <ul>
          <li><strong>Transverse Carpal Ligament (Flexor Retinaculum):</strong> Tough fibrous roof spanning the carpal arch.</li>
          <li><strong>Median Nerve (Bright Yellow):</strong> Passes directly underneath the ligament to supply the thumb, index, middle, and radial half of ring finger + Thenar muscles.</li>
          <li><strong>9 Flexor Tendons (White):</strong> 4 FDS + 4 FDP + 1 FPL tendons glide through the tunnel alongside the Median Nerve.</li>
          <li><strong>Lumbrical Muscles (4 Red):</strong> Flex MCP joints &amp; extend IP joints (precision writing posture).</li>
          <li><strong>Abductor Pollicis Brevis (Thenar) &amp; Flexor Carpi Ulnaris (Medial):</strong> Key surgical motor landmarks.</li>
        </ul>
      </div>

      <div class="info-box clinical-box">
        <h4>🩺 Clinical Signs: Carpal Tunnel Syndrome</h4>
        <p><strong>Tinel's Sign</strong> (tingling when tapping wrist) &amp; <strong>Phalen's Test</strong> (symptoms on 60s wrist flexion). Severe compression causes <strong>Thenar Eminence atrophy</strong> (wasting of Abductor Pollicis Brevis).</p>
      </div>
    `;
  }
}

function renderBloodGuide() {
  rightPanelTitle.textContent = '❤️ Cardiovascular Hemodynamics';
  rightPanelBody.innerHTML = `
    <span class="badge">DOUBLE CIRCULATION SIMULATOR</span>
    <p class="inspect-summary">Adjust Heart Rate (BPM) to observe pulsatile systole/diastole flow and real-time Cardiac Output across the Pulmonary and Systemic circuits.</p>
    <div class="info-box">
      <h4>Hemodynamic Pathway</h4>
      <ul>
        <li><strong>Right Heart (Blue):</strong> SVC/IVC → Right Atrium → Tricuspid Valve → Right Ventricle → Pulmonary Valve → Pulmonary Artery → Lungs.</li>
        <li><strong>Left Heart (Red):</strong> Pulmonary Veins → Left Atrium → Mitral Valve → Left Ventricle (3× thicker myocardium) → Aortic Valve → Aorta → Systemic Tissues.</li>
      </ul>
    </div>
    <div class="info-box clinical-box">
      <h4>📐 Cardiac Output (CO)</h4>
      <p><strong>CO = HR × SV</strong> (Normal resting SV ≈ 70 mL → 72 × 70 mL ≈ <strong>5.0 L/min</strong>). Mean Arterial Pressure: <strong>MAP = CO × SVR</strong>.</p>
    </div>
  `;
}

function renderPhysioGuide() {
  if (physioState.sub === 'muscle') {
    rightPanelTitle.textContent = '💪 Musculoskeletal Biomechanics';
    rightPanelBody.innerHTML = `
      <span class="badge">ANTAGONISTIC PAIR · CLASS 3 LEVER</span>
      <p class="inspect-summary">Muscles generate tension only by shortening. Observe the <strong>Biceps Brachii (Agonist)</strong> pulling the Radius while the <strong>Triceps (Antagonist)</strong> lengthens.</p>
      <div class="info-box">
        <h4>Class 3 Lever Mechanics</h4>
        <ul>
          <li><strong style="color:#eab308;">Fulcrum:</strong> Humeroulnar elbow hinge joint</li>
          <li><strong style="color:#16a34a;">Effort:</strong> Biceps tendon inserting on Radial Tuberosity</li>
          <li><strong style="color:#0284c7;">Load:</strong> Forearm &amp; hand weight</li>
        </ul>
      </div>
    `;
  } else if (physioState.chemSub === 'gas_exchange') {
    rightPanelTitle.textContent = '🧪 Alveolar Gas Exchange';
    rightPanelBody.innerHTML = `
      <span class="badge">RESPIRATORY BIOCHEMISTRY</span>
      <p class="inspect-summary">Cyan <strong>O₂</strong> diffuses down its partial pressure gradient (104 → 40 mmHg) into RBCs while amber <strong>CO₂</strong> diffuses out (45 → 40 mmHg).</p>
      <div class="info-box clinical-box">
        <h4>⚗️ Core Equations</h4>
        <p style="font-family:var(--font-mono);font-size:11.5px;">Hb + 4 O₂ ⇌ Hb(O₂)₄<br/>CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻</p>
      </div>
    `;
  } else {
    rightPanelTitle.textContent = '⚡ Excitation–Contraction Coupling';
    rightPanelBody.innerHTML = `
      <span class="badge">SLIDING FILAMENT BIOCHEMISTRY</span>
      <p class="inspect-summary">Press <strong>⚡ Fire Nerve Impulse</strong> to watch Action Potential → ACh → green <strong>Ca²⁺</strong> flood → gold <strong>ATP</strong> hydrolysis powering red Myosin cross-bridges to slide cyan Actin &amp; Z-discs inward!</p>
      <div class="info-box mnemonic-box">
        <h4>💡 Clinical Correlation: Myasthenia Gravis</h4>
        <p>Autoantibodies block nicotinic <strong>ACh receptors</strong> at this neuromuscular junction, causing fatigable muscle weakness (ptosis/diplopia).</p>
      </div>
    `;
  }
}

// =========================================================================
// BOTTOM INTERACTIVE DOCK
// =========================================================================
function renderBottomDock() {
  if (currentMode === 'atlas' || currentMode === 'quiz') {
    bottomDock.classList.add('hidden');
    return;
  }
  bottomDock.classList.remove('hidden');

  if (currentMode === 'surgical') {
    const methods = [
      ['forceps_guided', '01 Forceps-Guided'],
      ['sleeve_resection', '02 Sleeve Resection'],
      ['dorsal_slit', '03 Dorsal Slit'],
      ['plastibell', '04 Plastibell Clamp'],
      ['stapler_zsr', '05 ZSR Stapler'],
    ];
    const stages = [
      [0, 'Before'],
      [1, 'Anesthesia (DPNB)'],
      [2, 'Active Procedure'],
      [3, 'Sutures / Ring'],
      [4, 'Post-Op Healed'],
    ];
    bottomDock.innerHTML = `
      <div class="chip-grid">
        ${methods.map(([id, lbl]) => `<button class="chip-btn ${surgicalState.method === id ? 'active' : ''}" data-sm="${id}">${lbl}</button>`).join('')}
      </div>
      ${
        surgicalState.method === 'stapler_zsr'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:6px 13px;" id="fireStaplerBtn">⚡ Fire ZSR Stapler (Animate)</button>`
          : `<div class="chip-grid">${stages.map(([st, lbl]) => `<button class="chip-btn ${surgicalState.stage === st ? 'active' : ''}" data-st="${st}">${lbl}</button>`).join('')}</div>`
      }
    `;
    bottomDock.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () => {
        surgicalState.method = b.dataset.sm;
        engine.surgicalMod.setParams({ method: surgicalState.method, stage: surgicalState.stage });
        renderSurgicalCircumcisionGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-st]').forEach((b) => {
      b.addEventListener('click', () => {
        surgicalState.stage = parseInt(b.dataset.st, 10);
        engine.surgicalMod.setParams({ stage: surgicalState.stage });
        renderBottomDock();
      });
    });
    const fireBtn = document.getElementById('fireStaplerBtn');
    if (fireBtn) fireBtn.addEventListener('click', () => engine.surgicalMod.setParams({ fireStapler: true }));
  } else if (currentMode === 'skin_hand') {
    bottomDock.innerHTML = `
      <div class="chip-grid">
        <button class="chip-btn ${skinHandState.subMode === 'skin_histology' ? 'active' : ''}" data-sh="skin_histology">🔬 Skin Histology 3D Block</button>
        <button class="chip-btn ${skinHandState.subMode === 'hand_wrist' ? 'active' : ''}" data-sh="hand_wrist">✋ Surgical Hand &amp; Carpal Tunnel</button>
      </div>
      ${
        skinHandState.subMode === 'hand_wrist'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:6px 12px;" id="carpalRelBtn">${skinHandState.carpalReleased ? '↩ Restore Ligament' : '🔪 Release Carpal Ligament (Surgery)'}</button>`
          : ''
      }
    `;
    bottomDock.querySelectorAll('[data-sh]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.subMode = b.dataset.sh;
        engine.skinHandMod.setParams({ subMode: skinHandState.subMode });
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    const relBtn = document.getElementById('carpalRelBtn');
    if (relBtn) {
      relBtn.addEventListener('click', () => {
        skinHandState.carpalReleased = !skinHandState.carpalReleased;
        engine.skinHandMod.setParams({ carpalReleased: skinHandState.carpalReleased });
        renderBottomDock();
      });
    }
  } else if (currentMode === 'blood') {
    bottomDock.innerHTML = `
      <span class="telemetry-pill" id="teleBlood">72 BPM · CO: 5.0 L/min</span>
      <div class="slider-row" style="min-width:155px;margin-top:0;">
        <span>BPM</span>
        <input type="range" id="bpmSlider" min="45" max="180" value="${bloodState.bpm}" />
      </div>
      <div class="chip-grid">
        <button class="chip-btn" data-bpm="55">Sleep 55</button>
        <button class="chip-btn" data-bpm="72">Rest 72</button>
        <button class="chip-btn" data-bpm="140">Exercise 140</button>
        <button class="chip-btn ${bloodState.cutaway ? 'active' : ''}" id="cutawayBtn">🩻 Cutaway</button>
      </div>
    `;
    const sl = document.getElementById('bpmSlider');
    sl.addEventListener('input', () => {
      bloodState.bpm = parseInt(sl.value, 10);
      engine.bloodMod.setParams({ bpm: bloodState.bpm });
    });
    bottomDock.querySelectorAll('[data-bpm]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.bpm = parseInt(b.dataset.bpm, 10);
        sl.value = bloodState.bpm;
        engine.bloodMod.setParams({ bpm: bloodState.bpm });
      });
    });
    document.getElementById('cutawayBtn').addEventListener('click', (e) => {
      bloodState.cutaway = !bloodState.cutaway;
      e.target.classList.toggle('active', bloodState.cutaway);
      engine.bloodMod.setParams({ cutaway: bloodState.cutaway });
    });
  } else if (currentMode === 'physio') {
    bottomDock.innerHTML = `
      <div class="chip-grid">
        <button class="chip-btn ${physioState.sub === 'muscle' ? 'active' : ''}" data-ps="muscle">💪 Elbow Lever</button>
        <button class="chip-btn ${physioState.sub === 'chemical' && physioState.chemSub === 'gas_exchange' ? 'active' : ''}" data-ps="gas">🫁 Lung O₂/CO₂</button>
        <button class="chip-btn ${physioState.sub === 'chemical' && physioState.chemSub === 'muscle_atp' ? 'active' : ''}" data-ps="atp">⚡ Muscle Ca²⁺ + ATP</button>
      </div>
      ${
        physioState.sub === 'muscle'
          ? `<div class="slider-row" style="min-width:160px;margin-top:0;"><span>Flex</span><input type="range" id="flexSlider" min="5" max="132" value="${physioState.flexionDeg}" /></div><span class="telemetry-pill" id="telePhysio">45°</span>`
          : physioState.chemSub === 'muscle_atp'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 12px;" id="fireImpBtn">⚡ Fire Nerve Impulse</button><span class="telemetry-pill" id="telePhysio">Ready</span>`
          : `<span class="telemetry-pill" id="telePhysio">Hb + 4 O₂ ⇌ Hb(O₂)₄</span>`
      }
    `;
    bottomDock.querySelectorAll('[data-ps]').forEach((b) => {
      b.addEventListener('click', () => {
        const v = b.dataset.ps;
        if (v === 'muscle') {
          physioState.sub = 'muscle';
          engine.setPhysioSub('muscle');
        } else {
          physioState.sub = 'chemical';
          physioState.chemSub = v === 'gas' ? 'gas_exchange' : 'muscle_atp';
          engine.setPhysioSub('chemical');
          engine.chemMod.setParams({ subMode: physioState.chemSub });
        }
        renderPhysioGuide();
        renderBottomDock();
      });
    });
    const fSl = document.getElementById('flexSlider');
    if (fSl) {
      fSl.addEventListener('input', () => {
        physioState.autoAnimate = false;
        physioState.flexionDeg = parseInt(fSl.value, 10);
        engine.muscleMod.setParams({ autoAnimate: false, flexionDeg: physioState.flexionDeg });
      });
    }
    const fBtn = document.getElementById('fireImpBtn');
    if (fBtn) fBtn.addEventListener('click', () => engine.chemMod.setParams({ triggerImpulse: true }));
  }
}

function updateTelemetry(mode, data) {
  if (mode === 'blood') {
    const el = document.getElementById('teleBlood');
    if (el) el.textContent = `${data.bpm} BPM · CO: ${data.cardiacOutput} · ${data.cyclePhase}`;
  } else if (mode === 'physio') {
    const el = document.getElementById('telePhysio');
    if (!el) return;
    if (physioState.sub === 'muscle' && data.flexionDeg !== undefined) {
      el.textContent = `${data.flexionDeg}° · ${data.bicepsState}`;
      const sl = document.getElementById('flexSlider');
      if (sl && physioState.autoAnimate) sl.value = data.flexionDeg;
    } else if (data.stepLabel) {
      el.textContent = data.stepLabel;
    }
  }
}

// =========================================================================
// OSCE EXAM QUIZ ON REAL NIH 3D ORGANS
// =========================================================================
function loadOsceStation() {
  const q = OSCE_QUESTIONS[quizIndex];
  quizAnswered = false;
  quizProgress.textContent = `OSCE Station ${quizIndex + 1} / ${OSCE_QUESTIONS.length}`;
  quizScoreEl.textContent = `Score: ${quizScore} · Streak: ${quizStreak} 🔥`;
  quizPrompt.textContent = q.prompt;
  quizFeedback.className = 'quiz-feedback';
  quizFeedback.textContent = '';

  engine.selectOrgan(null);
  engine.atlasMod.resetAll();
  engine.setCameraPreset(q.targetId === 'spinal_cord' || q.targetId.includes('kidney') ? 'back' : 'front');
}

function handleOsceAnswer(organId) {
  if (quizAnswered) return;
  const q = OSCE_QUESTIONS[quizIndex];
  const target = NIH_ORGANS[q.targetId];
  const clicked = NIH_ORGANS[organId];

  if (organId === q.targetId) {
    quizAnswered = true;
    quizScore += 10;
    quizStreak += 1;
    quizScoreEl.textContent = `Score: ${quizScore} · Streak: ${quizStreak} 🔥`;
    quizFeedback.className = 'quiz-feedback ok';
    quizFeedback.innerHTML = `✅ <strong>Correct! ${target.name}</strong> (<em>${target.latin}</em>). ${target.mnemonic}`;
    engine.selectOrgan(q.targetId, null, true);
  } else {
    quizStreak = 0;
    quizScoreEl.textContent = `Score: ${quizScore} · Streak: ${quizStreak} 🔥`;
    quizFeedback.className = 'quiz-feedback err';
    quizFeedback.innerHTML = `❌ You clicked <strong>${clicked ? clicked.name : 'another organ'}</strong>. Rotate or use Surgical Hint!`;
  }
}

document.getElementById('quizHintBtn').addEventListener('click', () => {
  quizFeedback.className = 'quiz-feedback hint';
  quizFeedback.textContent = `💡 Hint: ${OSCE_QUESTIONS[quizIndex].hint}`;
});
document.getElementById('quizRevealBtn').addEventListener('click', () => {
  const q = OSCE_QUESTIONS[quizIndex];
  const t = NIH_ORGANS[q.targetId];
  quizAnswered = true;
  quizStreak = 0;
  quizFeedback.className = 'quiz-feedback hint';
  quizFeedback.innerHTML = `👁 Answer: <strong>${t.name}</strong> (<em>${t.latin}</em>) — zoomed &amp; highlighted on the NIH 3D Atlas!`;
  engine.selectOrgan(q.targetId, null, true);
});
document.getElementById('quizNextBtn').addEventListener('click', () => {
  quizIndex = (quizIndex + 1) % OSCE_QUESTIONS.length;
  loadOsceStation();
});

// =========================================================================
// MODE SWITCHER
// =========================================================================
function switchMode(newMode) {
  currentMode = newMode;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === newMode));
  hoverTooltip.style.display = 'none';
  engine.setMode(newMode);

  leftPanel.classList.toggle('hidden', newMode !== 'atlas');
  rightPanel.classList.toggle('hidden', newMode === 'quiz');
  quizBanner.classList.toggle('active', newMode === 'quiz');

  if (newMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
  else if (newMode === 'surgical') renderSurgicalCircumcisionGuide();
  else if (newMode === 'skin_hand') renderSkinHandGuide();
  else if (newMode === 'blood') renderBloodGuide();
  else if (newMode === 'physio') renderPhysioGuide();
  else if (newMode === 'quiz') {
    quizIndex = 0;
    quizScore = 0;
    quizStreak = 0;
    loadOsceStation();
  }
  renderBottomDock();
}

modeTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (btn) switchMode(btn.dataset.mode);
});

// Mobile Drawer Toggles
document.getElementById('mobileLayersBtn').addEventListener('click', () => {
  leftPanel.classList.toggle('mobile-closed');
  rightPanel.classList.add('mobile-closed');
});
document.getElementById('mobileInfoBtn').addEventListener('click', () => {
  rightPanel.classList.toggle('mobile-closed');
  leftPanel.classList.add('mobile-closed');
});

// Boot
renderSystemList();
renderAtlasInspector(null);
renderBottomDock();
