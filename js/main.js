import { AnatomyEngine } from './engine/AnatomyEngine.js';
import { ANATOMY_LIST, ANATOMY_STRUCTURES, LAYER_CONFIG, QUIZ_QUESTIONS } from './data/anatomyData.js';

// === DOM REFERENCES ===
const viewport = document.getElementById('viewport');
const hoverTooltip = document.getElementById('hoverTooltip');
const modeTabs = document.getElementById('modeTabs');
const leftPanel = document.getElementById('leftPanel');
const rightPanel = document.getElementById('rightPanel');
const rightPanelTitle = document.getElementById('rightPanelTitle');
const rightPanelBody = document.getElementById('rightPanelBody');
const layerList = document.getElementById('layerList');
const explodeSlider = document.getElementById('explodeSlider');
const explodeVal = document.getElementById('explodeVal');
const searchInput = document.getElementById('structureSearch');
const searchResults = document.getElementById('searchResults');
const bottomDock = document.getElementById('bottomDock');

// Quiz DOM
const quizBanner = document.getElementById('quizBanner');
const quizProgress = document.getElementById('quizProgress');
const quizScoreEl = document.getElementById('quizScore');
const quizPrompt = document.getElementById('quizPrompt');
const quizFeedback = document.getElementById('quizFeedback');
const quizHintBtn = document.getElementById('quizHintBtn');
const quizRevealBtn = document.getElementById('quizRevealBtn');
const quizNextBtn = document.getElementById('quizNextBtn');

// State
let currentMode = 'body';
let quizIndex = 0;
let quizScore = 0;
let quizStreak = 0;
let quizAnswered = false;

// Simulation local UI state
const bloodState = { bpm: 72, cutaway: false, playing: true };
const muscleState = { flexionDeg: 45, autoAnimate: true, showVectors: true };
const chemState = { subMode: 'gas_exchange', rate: 1.0, playing: true, autoCycle: true };
const clinState = { view: 'before' };

// === INIT 3D ENGINE ===
const engine = new AnatomyEngine(viewport, {
  onSelect: (id) => {
    if (currentMode === 'body') renderBodyInspector(id);
  },
  onHover: (id, x, y) => {
    if (currentMode === 'quiz') {
      // Hide names during Quiz Mode so she can genuinely test herself!
      hoverTooltip.style.display = 'none';
      return;
    }
    if (id && ANATOMY_STRUCTURES[id]) {
      hoverTooltip.textContent = ANATOMY_STRUCTURES[id].name;
      hoverTooltip.style.left = `${x + 14}px`;
      hoverTooltip.style.top = `${y - 12}px`;
      hoverTooltip.style.display = 'block';
    } else {
      hoverTooltip.style.display = 'none';
    }
  },
  onQuizClick: (clickedId) => handleQuizAnswer(clickedId),
  onTelemetry: (mode, data) => updateLiveTelemetry(mode, data),
});

// === BUILD LAYER CONTROLS ===
function renderLayerControls() {
  layerList.innerHTML = '';
  LAYER_CONFIG.forEach((layer) => {
    const st = engine.layerState[layer.id];
    const row = document.createElement('div');
    row.className = 'layer-row';
    row.innerHTML = `
      <div class="layer-top">
        <label class="layer-name-wrap">
          <span class="layer-dot" style="background:${layer.color}"></span>
          <span>${layer.name}</span>
        </label>
        <input type="checkbox" class="layer-toggle" data-layer-vis="${layer.id}" ${st.visible ? 'checked' : ''} />
      </div>
      <div class="slider-row">
        <span>Opacity</span>
        <input type="range" min="0.08" max="1" step="0.02" value="${st.opacity}" data-layer-op="${layer.id}" />
        <span data-op-label="${layer.id}">${Math.round(st.opacity * 100)}%</span>
      </div>
    `;
    layerList.appendChild(row);
  });

  layerList.querySelectorAll('[data-layer-vis]').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      engine.setLayerVisible(e.target.dataset.layerVis, e.target.checked);
    });
  });

  layerList.querySelectorAll('[data-layer-op]').forEach((sl) => {
    sl.addEventListener('input', (e) => {
      const id = e.target.dataset.layerOp;
      const val = parseFloat(e.target.value);
      engine.setLayerOpacity(id, val);
      const lbl = layerList.querySelector(`[data-op-label="${id}"]`);
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
    });
  });
}

// === SEARCH AUTOCOMPLETE ===
searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) {
    searchResults.classList.remove('open');
    return;
  }
  const matches = ANATOMY_LIST.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.latin.toLowerCase().includes(q) ||
      s.system.toLowerCase().includes(q)
  ).slice(0, 8);

  if (matches.length === 0) {
    searchResults.innerHTML = `<div class="search-item"><div class="search-item-sub">No matching structure found</div></div>`;
  } else {
    searchResults.innerHTML = matches
      .map(
        (m) => `
      <div class="search-item" data-pick="${m.id}">
        <div class="search-item-name">${m.name}</div>
        <div class="search-item-sub">${m.system} · <em>${m.latin}</em></div>
      </div>`
      )
      .join('');
  }
  searchResults.classList.add('open');

  searchResults.querySelectorAll('[data-pick]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.pick;
      engine.selectStructure(id, true);
      renderLayerControls();
      searchInput.value = '';
      searchResults.classList.remove('open');
    });
  });
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-wrap')) searchResults.classList.remove('open');
});

// === PRESETS, EXPLODED VIEW, CAMERA PRESETS ===
document.getElementById('presetGrid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-preset]');
  if (!btn) return;
  document.querySelectorAll('#presetGrid .chip-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  engine.applySystemPreset(btn.dataset.preset);
  renderLayerControls();
});

document.getElementById('cameraPresets').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cam]');
  if (!btn) return;
  engine.setCameraPreset(btn.dataset.cam);
});

explodeSlider.addEventListener('input', () => {
  const v = parseFloat(explodeSlider.value);
  engine.setExplode(v);
  explodeVal.textContent = `${Math.round(v * 100)}%`;
});

document.getElementById('showAllBtn').addEventListener('click', () => {
  engine.applySystemPreset('all');
  engine.setExplode(0);
  explodeSlider.value = 0;
  explodeVal.textContent = '0%';
  engine.setCameraPreset('front');
  renderLayerControls();
  renderBodyInspector(null);
});

// === RIGHT PANEL RENDERERS ===
function renderBodyInspector(id) {
  rightPanelTitle.textContent = '📖 Anatomy Inspector';

  if (!id || !ANATOMY_STRUCTURES[id]) {
    rightPanelBody.innerHTML = `
      <div class="info-box">
        <h4>How to Explore (3D Controls)</h4>
        <ul>
          <li><strong>Drag</strong> to rotate the 3D body 360°</li>
          <li><strong>Scroll / Pinch</strong> to zoom in &amp; out</li>
          <li><strong>Click any bone, muscle, or organ</strong> to inspect exam notes &amp; memory tricks</li>
          <li>Use the <strong>Layers panel</strong> on the left to peel off skin &amp; muscles!</li>
        </ul>
      </div>
      <div class="info-box">
        <h4>11 Organ Systems Quick Jump</h4>
        <p style="margin-bottom:8px;">Click any key structure below to zoom right in:</p>
        <div class="chip-grid" id="quickJumpChips">
          <button class="chip-btn" data-jump="heart">Heart</button>
          <button class="chip-btn" data-jump="lungs">Lungs</button>
          <button class="chip-btn" data-jump="brain">Brain</button>
          <button class="chip-btn" data-jump="diaphragm">Diaphragm</button>
          <button class="chip-btn" data-jump="liver">Liver</button>
          <button class="chip-btn" data-jump="stomach">Stomach</button>
          <button class="chip-btn" data-jump="kidneys">Kidneys</button>
          <button class="chip-btn" data-jump="femur">Femur</button>
          <button class="chip-btn" data-jump="biceps_brachii">Biceps</button>
          <button class="chip-btn" data-jump="spine">Spine</button>
        </div>
      </div>
      <div class="info-box mnemonic-box">
        <h4>🎓 Educational Purpose Only</h4>
        <p>Built for Foundation in Medicine (<em>Asasi Perubatan</em>) revision &amp; fun learning. Try the <strong>Exam Quiz</strong> tab once you finish exploring!</p>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-jump]').forEach((b) => {
      b.addEventListener('click', () => {
        engine.selectStructure(b.dataset.jump, true);
        renderLayerControls();
      });
    });
    return;
  }

  const s = ANATOMY_STRUCTURES[id];
  const isIso = engine.isolatedId === id;
  rightPanelBody.innerHTML = `
    <span class="badge">${s.system} · ${s.region}</span>
    <div class="inspect-title">${s.name}</div>
    <div class="inspect-latin">${s.latin}</div>
    <p class="inspect-summary">${s.summary}</p>

    <div class="action-row">
      <button class="btn" id="btnHidePart">🙈 Peel / Hide</button>
      <button class="btn ${isIso ? 'btn-primary' : ''}" id="btnIsolatePart">${isIso ? '↩ Un-Isolate' : '🔍 Isolate'}</button>
      <button class="btn" id="btnZoomPart">🎯 Focus</button>
    </div>

    <div class="info-box">
      <h4>Key Anatomy &amp; Exam Facts</h4>
      <ul>${s.details.map((d) => `<li>${d}</li>`).join('')}</ul>
    </div>

    <div class="info-box clinical-box">
      <h4>🩺 Clinical Note</h4>
      <p>${s.clinical}</p>
    </div>

    <div class="info-box mnemonic-box">
      <h4>💡 Exam Memory Trick (Mnemonic)</h4>
      <p>${s.mnemonic}</p>
    </div>
  `;

  document.getElementById('btnHidePart').addEventListener('click', () => {
    engine.hideStructure(id);
  });
  document.getElementById('btnIsolatePart').addEventListener('click', () => {
    engine.isolateStructure(id);
    renderBodyInspector(id);
  });
  document.getElementById('btnZoomPart').addEventListener('click', () => {
    engine.selectStructure(id, true);
  });
}

function renderBloodGuide() {
  rightPanelTitle.textContent = '❤️ Blood Flow Physiology';
  rightPanelBody.innerHTML = `
    <span class="badge">Double Circulation Simulator</span>
    <p class="inspect-summary">Watch glowing <strong>blue (deoxygenated)</strong> blood get pumped to the lungs to pick up O₂, returning as <strong>red (oxygenated)</strong> blood to supply the entire body.</p>

    <div class="info-box">
      <h4>Pathway Step-by-Step (Memorize for Exams!)</h4>
      <ul>
        <li><strong>1. Vena Cava → Right Atrium (RA):</strong> Deoxygenated blood returns from the body.</li>
        <li><strong>2. Tricuspid Valve → Right Ventricle (RV):</strong> Pumps blood up the <strong>Pulmonary Artery</strong> (blue!) to the lungs.</li>
        <li><strong>3. Lungs → Pulmonary Veins:</strong> Blood turns bright <strong>RED</strong> (oxygenated!) and enters the <strong>Left Atrium (LA)</strong>.</li>
        <li><strong>4. Mitral Valve → Left Ventricle (LV):</strong> Thickest wall pumps blood out the <strong>Aorta</strong> to the whole body.</li>
      </ul>
    </div>

    <div class="info-box clinical-box">
      <h4>📐 Cardiac Output Formula</h4>
      <p><strong>CO = Heart Rate (HR) × Stroke Volume (SV)</strong><br/>At 72 BPM × 70 mL ≈ <strong>5.0 L/min</strong>. Drag the BPM slider to Sprint (175 BPM) and watch Cardiac Output jump past 12 L/min!</p>
    </div>

    <div class="info-box mnemonic-box">
      <h4>💡 Valve Order Mnemonic</h4>
      <p><strong>"Try Pulling My Aorta"</strong> → <strong>T</strong>ricuspid → <strong>P</strong>ulmonary → <strong>M</strong>itral → <strong>A</strong>ortic.</p>
    </div>
  `;
}

function renderMuscleGuide() {
  rightPanelTitle.textContent = '💪 Muscle & Bone Mechanics';
  rightPanelBody.innerHTML = `
    <span class="badge">Antagonistic Pair · Class 3 Lever</span>
    <p class="inspect-summary">Muscles can only <strong>PULL</strong> (contract)—never push! That's why joints work in opposite pairs across bones.</p>

    <div class="info-box">
      <h4>How Elbow Flexion Works</h4>
      <ul>
        <li><strong>Biceps Brachii (Agonist):</strong> Shortens, bulges, and pulls upward on the <strong>Radius</strong> (radial tuberosity) via its white tendon.</li>
        <li><strong>Triceps Brachii (Antagonist):</strong> Simultaneously relaxes and stretches on the back of the humerus.</li>
        <li><strong>Extension (Straightening):</strong> Roles flip—Triceps contracts and pulls the <strong>Ulna (olecranon)</strong>!</li>
      </ul>
    </div>

    <div class="info-box clinical-box">
      <h4>⚙️ Class 3 Lever Physics (Arrows)</h4>
      <ul>
        <li><strong style="color:#facc15;">Yellow Ring (Fulcrum):</strong> Elbow hinge joint</li>
        <li><strong style="color:#4ade80;">Green Arrow (Effort):</strong> Biceps tendon pulling close to the joint</li>
        <li><strong style="color:#38bdf8;">Blue Arrow (Load):</strong> Weight in the hand</li>
      </ul>
      <p style="margin-top:5px;">Class 3 levers trade force for <strong>speed &amp; wide range of motion</strong> at the hand!</p>
    </div>

    <div class="info-box mnemonic-box">
      <h4>💡 Quick Exam Tip</h4>
      <p><strong>Origin</strong> = stays fixed (Scapula/Humerus). <strong>Insertion</strong> = moves when muscle contracts (Radius/Ulna).</p>
    </div>
  `;
}

function renderChemicalGuide() {
  rightPanelTitle.textContent = '🧪 Chemical & Cellular Lab';
  if (chemState.subMode === 'gas_exchange') {
    rightPanelBody.innerHTML = `
      <span class="badge">Respiratory Biochemistry</span>
      <div class="inspect-title" style="font-size:16px;margin-bottom:6px;">Alveolar Gas Exchange</div>
      <p class="inspect-summary">Inside each tiny air sac (<strong>alveolus</strong>), gases cross the thin respiratory membrane by <strong>simple diffusion</strong> down their partial pressure gradients.</p>

      <div class="info-box">
        <h4>Color Legend in 3D Scene</h4>
        <ul>
          <li><strong style="color:#22d3ee;">Cyan pairs (O₂):</strong> Diffuse DOWN from alveolus into red blood cells.</li>
          <li><strong style="color:#f59e0b;">Amber spheres (CO₂):</strong> Diffuse UP from capillary blood into alveolus to be exhaled.</li>
          <li><strong>Red Blood Cells:</strong> Watch them change from <em>venous purple-blue</em> (deoxyhemoglobin) to <em>bright crimson</em> (oxyhemoglobin)!</li>
        </ul>
      </div>

      <div class="info-box clinical-box">
        <h4>⚗️ Key Exam Equations</h4>
        <p style="font-family:var(--font-mono);font-size:11.5px;line-height:1.6;">
          1) Hb + 4 O₂ ⇌ Hb(O₂)₄<br/>
          2) CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻
        </p>
        <p style="margin-top:6px;">Catalyzed rapidly inside RBCs by <strong>Carbonic Anhydrase</strong>!</p>
      </div>
    `;
  } else {
    rightPanelBody.innerHTML = `
      <span class="badge">Excitation–Contraction Coupling</span>
      <div class="inspect-title" style="font-size:16px;margin-bottom:6px;">How Chemicals Make Muscles Pull</div>
      <p class="inspect-summary">Click <strong>⚡ Fire Nerve Impulse</strong> below to trigger the full 4-step sliding filament chemical reaction inside a muscle sarcomere!</p>

      <div class="info-box">
        <h4>4 Chemical Steps (Memorize!)</h4>
        <ul>
          <li><strong>1. Electrical Spark → ACh:</strong> Action potential arrives at the yellow motor neuron, releasing <strong>Acetylcholine (ACh)</strong> across the synaptic cleft.</li>
          <li><strong>2. Ca²⁺ Flood (Green):</strong> Sarcoplasmic reticulum releases <strong>Calcium (Ca²⁺)</strong>, which binds Troponin and uncovers binding sites on cyan <strong>Actin</strong>.</li>
          <li><strong>3. ATP Power Stroke (Gold):</strong> <strong>ATP → ADP + Pi</strong> powers red <strong>Myosin heads</strong> to grab Actin and pull the gray <strong>Z-discs</strong> inward!</li>
          <li><strong>4. Relaxation:</strong> Ca²⁺ is pumped back; fresh ATP detaches myosin so the sarcomere lengthens.</li>
        </ul>
      </div>

      <div class="info-box mnemonic-box">
        <h4>💡 Exam Clinical Link: Rigor Mortis</h4>
        <p>Fresh <strong>ATP</strong> is required to <em>detach</em> myosin from actin. After death, ATP runs out, so muscles lock stiffly in place!</p>
      </div>
    `;
  }
}

function renderClinicalGuide() {
  rightPanelTitle.textContent = '🩺 Clinical: Male Circumcision';
  const stepDescriptions = {
    before:
      '<strong>Before Circumcision (Uncircumcised):</strong> The prepuce (foreskin) is a double-layered fold of skin naturally covering and protecting the glans (tip).',
    step1:
      '<strong>Step 1 — Cleaning &amp; Local Numbing:</strong> The skin is cleaned with sterile antiseptic (cyan glow) and local anesthetic (lidocaine) is given so the patient feels no pain.',
    step2:
      '<strong>Step 2 — Gentle Separation &amp; Marking:</strong> The foreskin is gently checked, separated from the glans, and measured carefully so the exact length is marked evenly.',
    step3:
      '<strong>Step 3 — Protective Clamp / Removal:</strong> A protective medical clamp or ring shields the glans while the excess foreskin fold is cleanly removed (e.g., Clamp/Ring, Laser, or Freehand method).',
    step4:
      '<strong>Step 4 — Dissolvable Stitches &amp; Healing:</strong> Tiny absorbable stitches (yellow markers) or a healing ring close the edge neatly. Stitches dissolve on their own and tissue heals in ~1–2 weeks.',
    after:
      '<strong>After Circumcision (Healed):</strong> The foreskin fold is removed and the glans remains permanently uncovered with a smooth, healed margin behind the corona.',
  };

  rightPanelBody.innerHTML = `
    <span class="badge">Reproductive System · Educational Only</span>
    <p class="inspect-summary">A clean, textbook-style overview of <strong>Male Circumcision</strong> (<em>Berkhatan</em> — one of the most common minor surgical procedures in Malaysian medicine).</p>

    <div class="info-box clinical-box">
      <h4>Current 3D Diagram View</h4>
      <p>${stepDescriptions[clinState.view] || stepDescriptions.before}</p>
      <p style="margin-top:6px;font-size:11.5px;color:#94a3b8;">Color key: Peach = Skin/Foreskin · Rose = Glans &amp; Corona · Blue = Urethral canal · Cyan = Sterile field/Clamp · Gold = Dissolvable stitches.</p>
    </div>

    <div class="info-box">
      <h4>🛠️ Medical Equipment Used (Simple List)</h4>
      <ul>
        <li><strong>Antiseptic &amp; Sterile Drapes:</strong> Chlorhexidine or Povidone-iodine to prevent infection.</li>
        <li><strong>Local Anesthetic (Lidocaine):</strong> Small syringe or numbing cream (dorsal nerve block) for pain control.</li>
        <li><strong>Protective Clamp / Ring:</strong> e.g. <em>Gomco clamp</em>, <em>Plastibell</em>, or <em>Alisklamp</em> (very common in Malaysia) to shield the glans safely.</li>
        <li><strong>Forceps &amp; Surgical Scissors / Cautery:</strong> To hold tissue gently and stop minor bleeding cleanly.</li>
        <li><strong>Absorbable Sutures &amp; Sterile Gauze:</strong> Self-dissolving stitches so no stitch removal is needed.</li>
      </ul>
    </div>

    <div class="info-box">
      <h4>🔄 Difference: Before vs. After</h4>
      <table class="comp-table">
        <thead>
          <tr>
            <th>Aspect</th>
            <th>Before</th>
            <th>After (Healed)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Anatomy</strong></td>
            <td>Foreskin (prepuce) covers the glans</td>
            <td>Foreskin removed; glans uncovered</td>
          </tr>
          <tr>
            <td><strong>Daily Hygiene</strong></td>
            <td>Requires pulling back foreskin gently to wash underneath</td>
            <td>Simpler washing directly; less buildup (smegma)</td>
          </tr>
          <tr>
            <td><strong>Clinical Notes</strong></td>
            <td>Can occasionally develop tight foreskin (<em>phimosis</em>) or inflammation (<em>balanitis</em>)</td>
            <td>Prevents phimosis; lower risk of UTIs in infants &amp; certain infections</td>
          </tr>
          <tr>
            <td><strong>Recovery</strong></td>
            <td>—</td>
            <td>Usually heals in 7–14 days with sterile care</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="info-box mnemonic-box">
      <h4>🎓 Educational Disclaimer</h4>
      <p>Simplified schematic strictly for anatomy &amp; medical education. Clinical procedures are only performed by trained, licensed doctors.</p>
    </div>
  `;
}

// === BOTTOM SIMULATION DOCK ===
function renderBottomDock() {
  if (currentMode === 'body' || currentMode === 'quiz') {
    bottomDock.classList.add('hidden');
    return;
  }

  bottomDock.classList.remove('hidden');

  if (currentMode === 'blood') {
    bottomDock.innerHTML = `
      <span class="telemetry-pill" id="teleBlood">72 BPM · 5.0 L/min · Diastole</span>
      <div class="slider-row" style="min-width:170px;">
        <span>BPM</span>
        <input type="range" id="bpmSlider" min="45" max="180" step="1" value="${bloodState.bpm}" />
      </div>
      <div class="chip-grid">
        <button class="chip-btn" data-bpm="55">😴 Sleep 55</button>
        <button class="chip-btn" data-bpm="72">🧍 Rest 72</button>
        <button class="chip-btn" data-bpm="135">🏃 Jog 135</button>
        <button class="chip-btn" data-bpm="175">⚡ Sprint 175</button>
        <button class="chip-btn ${bloodState.cutaway ? 'active' : ''}" id="cutawayBtn">👁 X-Ray Heart</button>
        <button class="chip-btn" id="bloodPlayBtn">${bloodState.playing ? '⏸ Pause' : '▶ Play'}</button>
      </div>
    `;

    const bpmSlider = document.getElementById('bpmSlider');
    bpmSlider.addEventListener('input', () => {
      bloodState.bpm = parseInt(bpmSlider.value, 10);
      engine.updateLabParams('blood', { bpm: bloodState.bpm });
    });

    bottomDock.querySelectorAll('[data-bpm]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.bpm = parseInt(b.dataset.bpm, 10);
        bpmSlider.value = bloodState.bpm;
        engine.updateLabParams('blood', { bpm: bloodState.bpm });
      });
    });

    document.getElementById('cutawayBtn').addEventListener('click', (e) => {
      bloodState.cutaway = !bloodState.cutaway;
      e.target.classList.toggle('active', bloodState.cutaway);
      engine.updateLabParams('blood', { cutaway: bloodState.cutaway });
    });

    document.getElementById('bloodPlayBtn').addEventListener('click', (e) => {
      bloodState.playing = !bloodState.playing;
      e.target.textContent = bloodState.playing ? '⏸ Pause' : '▶ Play';
      engine.updateLabParams('blood', { playing: bloodState.playing });
    });
  } else if (currentMode === 'muscle') {
    bottomDock.innerHTML = `
      <span class="telemetry-pill" id="teleMuscle">45° · Biceps: Contracting</span>
      <div class="slider-row" style="min-width:190px;">
        <span>Extend</span>
        <input type="range" id="flexSlider" min="5" max="132" step="1" value="${muscleState.flexionDeg}" />
        <span>Flex</span>
      </div>
      <div class="chip-grid">
        <button class="chip-btn ${muscleState.autoAnimate ? 'active' : ''}" id="muscleAutoBtn">🔁 Auto Curl</button>
        <button class="chip-btn ${muscleState.showVectors ? 'active' : ''}" id="vectorBtn">📐 Force Arrows</button>
      </div>
    `;

    const flexSlider = document.getElementById('flexSlider');
    flexSlider.addEventListener('input', () => {
      muscleState.autoAnimate = false;
      muscleState.flexionDeg = parseInt(flexSlider.value, 10);
      document.getElementById('muscleAutoBtn').classList.remove('active');
      engine.updateLabParams('muscle', { autoAnimate: false, flexionDeg: muscleState.flexionDeg });
    });

    document.getElementById('muscleAutoBtn').addEventListener('click', (e) => {
      muscleState.autoAnimate = !muscleState.autoAnimate;
      e.target.classList.toggle('active', muscleState.autoAnimate);
      engine.updateLabParams('muscle', { autoAnimate: muscleState.autoAnimate });
    });

    document.getElementById('vectorBtn').addEventListener('click', (e) => {
      muscleState.showVectors = !muscleState.showVectors;
      e.target.classList.toggle('active', muscleState.showVectors);
      engine.updateLabParams('muscle', { showVectors: muscleState.showVectors });
    });
  } else if (currentMode === 'chemical') {
    bottomDock.innerHTML = `
      <div class="chip-grid">
        <button class="chip-btn ${chemState.subMode === 'gas_exchange' ? 'active' : ''}" data-chem="gas_exchange">🫁 Lung Gas Exchange (O₂/CO₂)</button>
        <button class="chip-btn ${chemState.subMode === 'muscle_atp' ? 'active' : ''}" data-chem="muscle_atp">⚡ Muscle Contraction (Ca²⁺ + ATP)</button>
      </div>
      ${
        chemState.subMode === 'muscle_atp'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:6px 12px;" id="fireImpulseBtn">⚡ Fire Nerve Impulse</button>`
          : ''
      }
      <span class="telemetry-pill" id="teleChem">Simulating...</span>
    `;

    bottomDock.querySelectorAll('[data-chem]').forEach((b) => {
      b.addEventListener('click', () => {
        chemState.subMode = b.dataset.chem;
        engine.updateLabParams('chemical', { subMode: chemState.subMode });
        renderChemicalGuide();
        renderBottomDock();
      });
    });

    const fireBtn = document.getElementById('fireImpulseBtn');
    if (fireBtn) {
      fireBtn.addEventListener('click', () => {
        engine.updateLabParams('chemical', { triggerImpulse: true });
      });
    }
  } else if (currentMode === 'clinical') {
    const btns = [
      ['before', '1. Before'],
      ['step1', 'Step 1: Clean & Numb'],
      ['step2', 'Step 2: Measure'],
      ['step3', 'Step 3: Clamp/Remove'],
      ['step4', 'Step 4: Stitch & Heal'],
      ['after', '✨ After (Healed)'],
    ];
    bottomDock.innerHTML = `
      <div class="chip-grid">
        ${btns
          .map(
            ([id, label]) =>
              `<button class="chip-btn ${clinState.view === id ? 'active' : ''}" data-clin="${id}">${label}</button>`
          )
          .join('')}
      </div>
    `;
    bottomDock.querySelectorAll('[data-clin]').forEach((b) => {
      b.addEventListener('click', () => {
        clinState.view = b.dataset.clin;
        engine.updateLabParams('clinical', { view: clinState.view });
        renderClinicalGuide();
        renderBottomDock();
      });
    });
  }
}

function updateLiveTelemetry(mode, data) {
  if (mode === 'blood') {
    const el = document.getElementById('teleBlood');
    if (el) el.textContent = `${data.bpm} BPM · CO: ${data.cardiacOutput} · ${data.cyclePhase}`;
  } else if (mode === 'muscle') {
    const el = document.getElementById('teleMuscle');
    if (el) el.textContent = `${data.flexionDeg}° · Biceps: ${data.bicepsState}`;
    const sl = document.getElementById('flexSlider');
    if (sl && muscleState.autoAnimate) sl.value = data.flexionDeg;
  } else if (mode === 'chemical') {
    const el = document.getElementById('teleChem');
    if (el) el.textContent = data.stepLabel;
  }
}

// === EXAM QUIZ MODE ===
function loadQuizQuestion() {
  const q = QUIZ_QUESTIONS[quizIndex];
  quizAnswered = false;
  quizProgress.textContent = `Question ${quizIndex + 1} / ${QUIZ_QUESTIONS.length}`;
  quizScoreEl.textContent = `Score: ${quizScore} · Streak: ${quizStreak} 🔥`;
  quizPrompt.textContent = q.prompt;
  quizFeedback.className = 'quiz-feedback';
  quizFeedback.textContent = '';

  engine.selectStructure(null);
  engine.focusQuizLayers(q.layerFocus);
  engine.setCameraPreset(q.targetId === 'kidneys' ? 'back' : 'front');
}

function handleQuizAnswer(clickedId) {
  if (quizAnswered) return;
  const q = QUIZ_QUESTIONS[quizIndex];
  const clicked = ANATOMY_STRUCTURES[clickedId];
  const target = ANATOMY_STRUCTURES[q.targetId];

  if (clickedId === q.targetId) {
    quizAnswered = true;
    quizScore += 10;
    quizStreak += 1;
    quizScoreEl.textContent = `Score: ${quizScore} · Streak: ${quizStreak} 🔥`;
    quizFeedback.className = 'quiz-feedback ok';
    quizFeedback.innerHTML = `✅ <strong>Correct! That's the ${target.name}</strong> (<em>${target.latin}</em>). ${target.mnemonic}`;
    engine.selectStructure(q.targetId, true);
  } else {
    quizStreak = 0;
    quizScoreEl.textContent = `Score: ${quizScore} · Streak: ${quizStreak} 🔥`;
    quizFeedback.className = 'quiz-feedback err';
    quizFeedback.innerHTML = `❌ You clicked <strong>${clicked ? clicked.name : 'another structure'}</strong>. Try again or press <em>Show Hint</em>!`;
  }
}

quizHintBtn.addEventListener('click', () => {
  const q = QUIZ_QUESTIONS[quizIndex];
  quizFeedback.className = 'quiz-feedback hint';
  quizFeedback.textContent = `💡 Hint: ${q.hint}`;
});

quizRevealBtn.addEventListener('click', () => {
  const q = QUIZ_QUESTIONS[quizIndex];
  const target = ANATOMY_STRUCTURES[q.targetId];
  quizAnswered = true;
  quizStreak = 0;
  quizFeedback.className = 'quiz-feedback hint';
  quizFeedback.innerHTML = `👁 Answer: <strong>${target.name}</strong> (<em>${target.latin}</em>) — highlighted in blue on the 3D model!`;
  engine.selectStructure(q.targetId, true);
});

quizNextBtn.addEventListener('click', () => {
  quizIndex = (quizIndex + 1) % QUIZ_QUESTIONS.length;
  loadQuizQuestion();
});

// === MODE SWITCHER ===
function switchMode(newMode) {
  currentMode = newMode;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === newMode));
  hoverTooltip.style.display = 'none';

  engine.setMode(newMode);

  const showLeft = newMode === 'body';
  const showRight = newMode !== 'quiz';
  leftPanel.classList.toggle('hidden', !showLeft);
  rightPanel.classList.toggle('hidden', !showRight);
  quizBanner.classList.toggle('active', newMode === 'quiz');

  if (newMode === 'body') {
    engine.applySystemPreset('all');
    renderLayerControls();
    renderBodyInspector(engine.selectedId);
  } else if (newMode === 'blood') {
    engine.updateLabParams('blood', bloodState);
    renderBloodGuide();
  } else if (newMode === 'muscle') {
    engine.updateLabParams('muscle', muscleState);
    renderMuscleGuide();
  } else if (newMode === 'chemical') {
    engine.updateLabParams('chemical', chemState);
    renderChemicalGuide();
  } else if (newMode === 'clinical') {
    engine.updateLabParams('clinical', clinState);
    renderClinicalGuide();
  } else if (newMode === 'quiz') {
    quizIndex = 0;
    quizScore = 0;
    quizStreak = 0;
    loadQuizQuestion();
  }

  renderBottomDock();
}

modeTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mode]');
  if (!btn) return;
  switchMode(btn.dataset.mode);
});

// === MOBILE DRAWER TOGGLES ===
document.getElementById('mobileLayersBtn').addEventListener('click', () => {
  leftPanel.classList.toggle('mobile-closed');
  rightPanel.classList.add('mobile-closed');
});

document.getElementById('mobileInfoBtn').addEventListener('click', () => {
  rightPanel.classList.toggle('mobile-closed');
  leftPanel.classList.add('mobile-closed');
});

// === INITIALIZE ===
renderLayerControls();
renderBodyInspector(null);
renderBottomDock();
