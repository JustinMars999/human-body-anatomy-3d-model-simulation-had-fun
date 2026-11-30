import { AnatomyEngine } from './engine/AnatomyEngine.js';
import { NIH_ORGANS, NIH_ORGAN_LIST, NIH_SYSTEMS, OSCE_QUESTIONS } from './data/nihCatalog.js';
import { SurgicalVideoPlayer } from './ui/surgicalVideoPlayer.js';

// === DOM ===
const viewport = document.getElementById('viewport');
const hoverTooltip = document.getElementById('hoverTooltip');
const loadPill = document.getElementById('loadPill');
const loadText = document.getElementById('loadText');
const stepBanner = document.getElementById('stepBanner');
const modeTabs = document.getElementById('modeTabs');
const leftPanel = document.getElementById('leftPanel');
const rightPanel = document.getElementById('rightPanel');
const rightPanelTitle = document.getElementById('rightPanelTitle');
const rightPanelBody = document.getElementById('rightPanelBody');
const systemList = document.getElementById('systemList');
const bottomDock = document.getElementById('bottomDock');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const labelsToggleBtn = document.getElementById('labelsToggleBtn');
const spinToggleBtn = document.getElementById('spinToggleBtn');

// Quiz DOM
const quizBanner = document.getElementById('quizBanner');
const quizProgress = document.getElementById('quizProgress');
const quizScoreEl = document.getElementById('quizScore');
const quizPrompt = document.getElementById('quizPrompt');
const quizFeedback = document.getElementById('quizFeedback');

// State
let currentMode = 'atlas';
let isDark = false;
let labelMode = 'clean'; // 'clean' | 'dots' | 'off'
let autoSpin = false;
let activePinCard = null; // { title, fn } when user clicks ANY 3D pin label!

let quizIndex = 0;
let quizScore = 0;
let quizStreak = 0;
let quizAnswered = false;

const surgicalState = { method: 'stapler_zsr', stage: 2, walkthroughPlaying: false };
const skinHandState = { subMode: 'female_repro', carpalReleased: false, maleCircumcised: false, skinTemp: 'hot' };
const bloodState = { bpm: 72, cutaway: false, playing: true };
const physioState = { sub: 'muscle', region: 'arm', flexionDeg: 50, autoAnimate: true, chemSub: 'gas_exchange' };

const surgicalVideo = new SurgicalVideoPlayer(document.getElementById('surgicalVideoCard'));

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
  onPinInfo: (title, fn) => {
    activePinCard = { title, fn };
    refreshCurrentRightPanel();
    rightPanelBody.scrollTop = 0;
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

function pinFocusHtml() {
  if (!activePinCard) return '';
  return `
    <div class="pin-focus-card">
      <h4>📍 ${activePinCard.title}</h4>
      <p>${activePinCard.fn}</p>
    </div>
  `;
}

function refreshCurrentRightPanel() {
  if (currentMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
  else if (currentMode === 'surgical') renderSurgicalCircumcisionGuide();
  else if (currentMode === 'skin_hand') renderSkinHandGuide();
  else if (currentMode === 'blood') renderBloodGuide();
  else if (currentMode === 'physio') renderPhysioGuide();
}

// === TOP BAR TOGGLES: 3-STATE LABELS (Clean -> Dots -> Off), 360° SPIN, THEME ===
labelsToggleBtn.addEventListener('click', () => {
  labelMode = labelMode === 'clean' ? 'dots' : labelMode === 'dots' ? 'off' : 'clean';
  document.body.classList.toggle('labels-dots', labelMode === 'dots');
  engine.setShowLabels(labelMode !== 'off');
  labelsToggleBtn.classList.toggle('active', labelMode !== 'off');
  labelsToggleBtn.textContent = labelMode === 'clean' ? '🏷️ Labels' : labelMode === 'dots' ? '📍 Dots' : '🚫 Labels';
});

spinToggleBtn.addEventListener('click', () => {
  autoSpin = !autoSpin;
  spinToggleBtn.classList.toggle('active', autoSpin);
  engine.setAutoRotate(autoSpin);
});

themeToggleBtn.addEventListener('click', () => {
  isDark = !isDark;
  document.body.classList.toggle('dark-mode', isDark);
  themeToggleBtn.textContent = isDark ? '☀️ Light' : '🌙 Dark';
  engine.setTheme(isDark ? 'dark' : 'light');
});

// === 360° TURNTABLE SLIDER ===
const rotSlider = document.getElementById('rotate360Slider');
const rotVal = document.getElementById('rotate360Val');
rotSlider.addEventListener('input', () => {
  const deg = parseInt(rotSlider.value, 10);
  rotVal.textContent = `${deg}°`;
  engine.setTurntableAngle(deg);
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
  activePinCard = null;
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

// === EXPLODE, X-RAY, HD LAYERS, CAMERA ===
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
  if (!btn) return;
  if (btn.dataset.cam === 'pelvis') {
    // Auto-switch to Female, peel blocking digestive layer, X-ray pelvis, and zoom straight onto Uterus & Ovaries!
    document.querySelectorAll('#sexSwitch .chip-btn').forEach((b) => b.classList.toggle('active', b.dataset.sex === 'female'));
    engine.atlasMod.setSex('female');
    engine.atlasMod.setSystemVisible('digestive', false);
    engine.atlasMod.setSystemVisible('skeletal', false);
    engine.atlasMod.setSystemVisible('reproductive', true);
    renderSystemList();
    setTimeout(() => engine.selectOrgan('uterus', null, true), 450);
    return;
  }
  engine.setCameraPreset(btn.dataset.cam);
});

document.getElementById('resetAtlasBtn').addEventListener('click', () => {
  activePinCard = null;
  engine.atlasMod.resetAll();
  explodeSlider.value = 0;
  explodeVal.textContent = '0%';
  rotSlider.value = 0;
  rotVal.textContent = '0°';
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
      ${pinFocusHtml()}
      <div class="info-box clinical-box">
        <h4>🏥 NIH Visible Human 3D Atlas (${sex === 'male' ? 'Male' : 'Female'})</h4>
        <p>Every organ is now <strong>labeled live in 3D</strong>! Drag anywhere (or slide <strong>360° Rotation</strong> / click <strong>🔄 360°</strong>) to rotate freely. Click <strong>Liver, Heart, or Brain</strong> to unlock internal sub-structure callout pins!</p>
      </div>
      <div class="section-label">Quick Explore Organs (Click to Zoom &amp; Label)</div>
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
    `;
    rightPanelBody.querySelectorAll('[data-jump]').forEach((card) => {
      card.addEventListener('click', () => {
        activePinCard = null;
        engine.selectOrgan(card.dataset.jump, null, true);
      });
    });
    return;
  }

  const o = NIH_ORGANS[organId];
  const isIso = engine.atlasMod.state.isolatedOrgan === organId;

  rightPanelBody.innerHTML = `
    ${pinFocusHtml()}
    <span class="badge">${o.system.toUpperCase()} · NIH VISIBLE HUMAN 3D</span>
    <div class="inspect-title">${o.name}</div>
    <div class="inspect-latin">${o.latin}</div>
    ${submeshName ? `<div class="submesh-badge">Selected Part: ${submeshName}</div>` : ''}
    <p class="inspect-summary">${o.summary}</p>

    <div class="action-row">
      <button class="btn" id="btnPeelOrgan">🙈 Peel/Hide</button>
      <button class="btn ${isIso ? 'btn-primary' : ''}" id="btnIsoOrgan">${isIso ? '↩ Show All' : '🔍 Isolate'}</button>
      <button class="btn" id="btnZoomOrgan">🎯 Zoom</button>
    </div>

    ${
      o.subLabels
        ? `<div class="info-box"><h4>📍 Labeled Sub-Parts (Click Yellow Pins in 3D!)</h4><ul>${o.subLabels
            .map((sl) => `<li><strong>${sl.name}:</strong> ${sl.fn}</li>`)
            .join('')}</ul></div>`
        : ''
    }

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
  document.getElementById('btnZoomOrgan').addEventListener('click', () => engine.focusOrgan(organId));
}

function renderSurgicalCircumcisionGuide() {
  rightPanelTitle.textContent = '🔪 NHS Surgical Guide: Circumcision';
  const methodGuides = {
    forceps_guided: {
      title: '01 · Forceps-Guided Method (WHO Standard)',
      steps: [
        'Clean with Chlorhexidine / Povidone-iodine; gently separate adhesions and mark coronal line.',
        'Palpate glans safely proximal before clamping angled Kocher forceps obliquely (protects ventral frenulum).',
        'Excise foreskin cleanly along distal clamp edge with #15 scalpel, secure hemostasis (6 o\'clock frenular artery), and close with 4-0 Vicryl Rapide.',
      ],
    },
    sleeve_resection: {
      title: '02 · Sleeve Resection Method (Precision)',
      steps: [
        'Mark two circumferential rings: outer skin at corona & inner mucosal cuff ~5–10 mm proximal to corona.',
        'Incise outer & inner rings down to Buck\'s fascia with #15 scalpel under direct vision.',
        'Excise sleeve cleanly, achieve meticulous hemostasis, and approximate skin to mucosal cuff with dissolvable stitches.',
      ],
    },
    dorsal_slit: {
      title: '03 · Dorsal Slit Method (Preferred in Phimosis)',
      steps: [
        'Clamp two mosquito hemostats at 10 & 2 o\'clock on preputial opening.',
        'Advance blunt blade of straight scissors at 12 o\'clock (confirm NOT in urethral meatus!) stopping 5 mm from corona.',
        'Retract split flaps, trim circumferentially leaving 5 mm mucosal cuff, secure bleeders, and place interrupted absorbable sutures.',
      ],
    },
    plastibell: {
      title: '04 · Plastibell Ring Clamp (NHS Pediatric / Figs 1–4)',
      steps: [
        'Perform small dorsal slit so the correctly sized translucent Plastibell cone seats snugly over the glans.',
        'Tie braided non-absorbable silk ligature tightly inside the bell groove, trim excess foreskin, and snap off handle.',
        'Zero stitches required — ischemic rim & ring separate naturally in 7–10 days.',
      ],
    },
    stapler_zsr: {
      title: '05 · Disposable Circular Stapler (ZSR — Malaysian Standard)',
      steps: [
        'Measure glans with sizing ring & insert metallic Inner Bell over glans as a rigid protective shield.',
        'Seat white Host Shell over center rod and twist bottom Adjusting Knob clockwise until flush.',
        'Remove Red Safety Cap & squeeze Twin Handles firmly for 30s — Circular Blade cuts & titanium micro-staples seal simultaneously!',
      ],
    },
  };

  const m = methodGuides[surgicalState.method];

  rightPanelBody.innerHTML = `
    ${pinFocusHtml()}
    <span class="badge">NHS UK / BAUS CLINICAL PROTOCOL · EDUCATIONAL ONLY</span>
    <div class="inspect-title" style="font-size:15.5px;margin-bottom:6px;">${m.title}</div>

    <div class="info-box clinical-box">
      <h4>🏥 NHS Clinical Indications</h4>
      <ul>
        <li><strong>Phimosis:</strong> Tight non-retractable foreskin causing pain or urinary obstruction.</li>
        <li><strong>Paraphimosis:</strong> Surgical emergency — retracted foreskin trapped behind glans cutting off blood flow.</li>
        <li><strong>Recurrent Balanoposthitis &amp; Lichen Sclerosus (BXO):</strong> Chronic scarring inflammation.</li>
      </ul>
    </div>

    <div class="info-box warn-box">
      <h4>⚠️ Anesthesia Safety Rule (DPNB — Exam Classic!)</h4>
      <p>Inject <strong>PLAIN 1% Lidocaine (WITHOUT Adrenaline/Epinephrine!)</strong> at <strong>10 &amp; 2 o'clock</strong> at penile base. Adrenaline causes end-artery vasoconstriction &amp; necrosis!</p>
    </div>

    <div class="info-box">
      <h4>📋 Step-by-Step Operative Technique (Click 3D Pins!)</h4>
      <ul>${m.steps.map((s) => `<li>${s}</li>`).join('')}</ul>
    </div>

    <div class="info-box">
      <h4>📅 NHS Recovery Timeline &amp; Aftercare</h4>
      <ul>
        <li><strong>Days 1–3:</strong> Peak swelling &amp; bruising (normal); paracetamol/ibuprofen; rest 48 hours.</li>
        <li><strong>After 24–48 h:</strong> Gentle shower OK (pat dry); <strong>avoid baths ≥ 2 weeks</strong>; apply Vaseline to sensitive glans.</li>
        <li><strong>Weeks 2–6:</strong> Dissolvable stitches fall out; full tissue healing takes 4–6 weeks (abstain from sexual activity ≥ 4 weeks).</li>
        <li><strong>🚨 Red Flags (Urgent Care):</strong> Persistent bleeding, inability to pass urine, worsening severe pain, spreading redness, pus, or fever.</li>
      </ul>
    </div>
  `;
}

function renderSkinHandGuide() {
  if (skinHandState.subMode === 'skin_histology') {
    rightPanelTitle.textContent = '🔬 Skin Histology & Sweating';
    const tempBadge =
      skinHandState.skinTemp === 'hot'
        ? '🥵 HOT (39°C) · SWEATING & VASODILATION ACTIVE'
        : skinHandState.skinTemp === 'cold'
        ? '🥶 COLD (10°C) · GOOSEBUMPS & VASOCONSTRICTION'
        : '😌 NORMAL (37°C) · HOMEOSTASIS BASELINE';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${tempBadge}</span>
      <p class="inspect-summary">Watch live <strong>sweat droplets</strong> rise up the Eccrine Sweat Gland duct, emerge at the skin pore, and evaporate for evaporative cooling! Switch between <strong>Hot, Normal &amp; Cold</strong> below.</p>
      <div class="info-box clinical-box">
        <h4>🌡️ Thermoregulation (Hypothalamus Control)</h4>
        <ul>
          <li><strong>When Hot (Sweating):</strong> Sympathetic cholinergic nerves trigger <strong>Eccrine Sweat Glands</strong> (water + NaCl evaporation cools skin) &amp; dermal arterioles <strong>vasodilate</strong>!</li>
          <li><strong>When Cold (Goosebumps):</strong> <strong>Arrector Pili muscles</strong> contract to lift hairs upright &amp; dermal vessels <strong>vasoconstrict</strong> to conserve core heat!</li>
        </ul>
      </div>
      <div class="info-box">
        <h4>🔥 Burn Depth (OSCE Essential!)</h4>
        <ul>
          <li><strong>1st Degree:</strong> Epidermis only (red, painful, no blisters).</li>
          <li><strong>2nd Degree:</strong> Epidermis + Dermis (blisters, very painful).</li>
          <li><strong>3rd Degree:</strong> Down into Hypodermis (leathery, painless — nerves destroyed!).</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'hand_wrist') {
    rightPanelTitle.textContent = '✋ Hand Surgery & Carpal Tunnel';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">PALMAR SURGICAL ANATOMY</span>
      <p class="inspect-summary">Click any 3D label to read its function, or click <strong>🔪 Release Carpal Ligament</strong> below to simulate Carpal Tunnel decompression surgery!</p>
      <div class="info-box clinical-box">
        <h4>🩺 Carpal Tunnel Syndrome Tests</h4>
        <p><strong>Tinel's Sign</strong> (tingling tapping over ligament) &amp; <strong>Phalen's Test</strong> (60s wrist flexion). Severe median nerve compression causes <strong>Thenar Eminence</strong> wasting.</p>
      </div>
    `;
  } else if (skinHandState.subMode === 'leg_knee') {
    rightPanelTitle.textContent = '🦵 Surgical Leg, Knee & Foot';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">LOWER LIMB SURGICAL ANATOMY</span>
      <p class="inspect-summary">Rotate 360° and click any 3D label on the Leg, Knee &amp; 5-Toe Foot to inspect bones, ligaments, arteries, and surgical nerve danger zones!</p>
      <div class="info-box warn-box">
        <h4>⚠️ Classic Surgical Danger Zone</h4>
        <p>The <strong>Common Fibular (Peroneal) Nerve</strong> wraps right around the lateral Fibular Neck — compression from tight plaster casts or trauma causes <strong>Foot Drop</strong> (loss of ankle dorsiflexion)!</p>
      </div>
      <div class="info-box clinical-box">
        <h4>🩺 Knee Exam &amp; Unhappy Triad</h4>
        <ul>
          <li><strong>Unhappy Triad:</strong> ACL + MCL + Medial Meniscus tear.</li>
          <li><strong>Dorsalis Pedis Pulse:</strong> Always palpate top of foot after leg/knee trauma!</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'female_repro') {
    rightPanelTitle.textContent = '♀ Female Reproductive System';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">GYNECOLOGY &amp; OBSTETRICS ANATOMY</span>
      <p class="inspect-summary">Magnified 3D cutaway of the <strong>Female Reproductive Organs</strong> — click any 3D label to read its function &amp; clinical significance!</p>
      <div class="info-box clinical-box">
        <h4>🏥 Key Surgical &amp; Exam Pearls</h4>
        <ul>
          <li><strong>Ureter Danger ("Water under the bridge"):</strong> Uterine artery crosses superior to the ureter ~2 cm lateral to the Cervix — #1 injury risk in hysterectomy!</li>
          <li><strong>Ectopic Pregnancy:</strong> Most commonly implants in the <strong>Ampulla</strong> of the Fallopian Tube (surgical emergency if ruptured).</li>
          <li><strong>Menstrual Cycle:</strong> Endometrium thickens under Estrogen/Progesterone and sheds when progesterone drops.</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'male_repro') {
    rightPanelTitle.textContent = '♂ Male Reproductive (Before / After)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${skinHandState.maleCircumcised ? 'AFTER CIRCUMCISION (GLANS UNCOVERED)' : 'BEFORE CIRCUMCISION (INTACT PREPUCE)'}</span>
      <p class="inspect-summary">Use the <strong>Before / After Circumcision</strong> toggle below to compare the exact 3D anatomy directly on the male model!</p>

      <div class="info-box clinical-box">
        <h4>🔬 State-of-the-Art Clinical Research Summary (Evidence-Based Medicine!)</h4>
        <ul>
          <li><strong>🦠 Microbiome &amp; Hygiene (mBio / Microbiology):</strong> Removing the moist sub-preputial pocket significantly reduces anaerobic bacterial colonization &amp; eliminates smegma buildup.</li>
          <li><strong>🛡️ Infection &amp; UTI Risk (WHO / Cochrane RCTs):</strong> Large randomized trials found ~50–60% lower female-to-male HIV risk in high-prevalence regions, ~30–40% lower high-risk HPV/HSV-2, ~90% lower infant UTI risk, and zero future risk of phimosis/paraphimosis.</li>
          <li><strong>⚡ Sensation &amp; Function (<em>Journal of Urology</em> / Bossio et al.):</strong> Modern quantitative sensory testing shows that while the intact foreskin has fine-touch Meissner's receptors &amp; gliding skin mobility, healed circumcised men show <strong>no significant drop in overall sexual function, satisfaction, or glans sensitivity</strong>.</li>
          <li><strong>🌍 Medical Guidelines Debate (NHS vs. WHO/AAP):</strong> NHS (UK) &amp; European guidelines recommend it mainly for medical indications (phimosis, BXO, recurrent balanitis), whereas WHO &amp; CDC highlight preventive health benefits — a classic university Medical Ethics debate!</li>
        </ul>
      </div>

      <div class="info-box">
        <h4>🏥 Core Urological Exam Pearls</h4>
        <ul>
          <li><strong>Sperm Pathway ("SEVEN UP"):</strong> Seminiferous tubules → Epididymis → Vas deferens → Ejaculatory duct → Urethra → Penis!</li>
          <li><strong>Prostate Zones:</strong> Transition zone = BPH; Peripheral zone = Prostate cancer (DRE).</li>
          <li><strong>Testicular Torsion:</strong> Acute twisting of spermatic cord — 6-hour surgical emergency!</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'eye_3d') {
    rightPanelTitle.textContent = '👁️ Human Eye (Ophthalmology)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">SPECIAL SENSES · 3D CUTAWAY</span>
      <p class="inspect-summary">Click any 3D label to learn how light refracts through the <strong>Cornea &amp; Lens</strong> onto the <strong>Retina</strong> and travels via the <strong>Optic Nerve (CN II)</strong>!</p>
      <div class="info-box clinical-box">
        <h4>🏥 High-Yield Eye Exam Conditions</h4>
        <ul>
          <li><strong>Cataract:</strong> Opacification of the crystalline lens → painless progressive blurred vision.</li>
          <li><strong>Glaucoma:</strong> Raised intraocular pressure damaging the Optic Nerve head (cupping).</li>
          <li><strong>Extraocular Nerve Formula:</strong> <strong>LR6 SO4 (all others CN III)</strong> — Lateral Rectus (CN VI), Superior Oblique (CN IV)!</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'ear_3d') {
    rightPanelTitle.textContent = '👂 Human Ear (ENT Anatomy)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">OUTER · MIDDLE · INNER EAR</span>
      <p class="inspect-summary">Trace sound waves from the <strong>Pinna → Ear Canal → Eardrum → 3 Ossicles → Cochlea → CN VIII</strong>, and inspect the <strong>Semicircular Canals</strong> for balance!</p>
      <div class="info-box clinical-box">
        <h4>🏥 Bedside Hearing Tests (OSCE!)</h4>
        <ul>
          <li><strong>Rinne Test (512 Hz):</strong> Normal = Air Conduction &gt; Bone Conduction (AC &gt; BC).</li>
          <li><strong>Conductive Hearing Loss:</strong> Wax, perforated eardrum, otitis media, or otosclerosis (stapes fixation).</li>
          <li><strong>Sensorineural Loss:</strong> Cochlear hair cell or CN VIII damage.</li>
        </ul>
      </div>
    `;
  } else {
    rightPanelTitle.textContent = '👃 Nose, Sinuses & 👄 Mouth (ENT)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">UPPER AIRWAY &amp; ORAL CAVITY</span>
      <p class="inspect-summary">Sagittal ENT cross-section showing <strong>Sinuses, Olfactory Bulb, Nasal Turbinates, Palate, Teeth, Tongue, Epiglottis, Trachea &amp; Esophagus</strong>!</p>
      <div class="info-box clinical-box">
        <h4>🏥 Hospital ENT &amp; Airway Pearls</h4>
        <ul>
          <li><strong>Epistaxis (Nosebleed):</strong> ~90% arise anteriorly from <strong>Kiesselbach's Plexus (Little's area)</strong> — pinch the soft nose forward!</li>
          <li><strong>Swallowing Safety:</strong> Soft palate seals nasopharynx; <strong>Epiglottis</strong> seals larynx so food passes posteriorly into Esophagus.</li>
          <li><strong>Tongue Motor Nerve:</strong> Hypoglossal Nerve (<strong>CN XII</strong>) — lesion causes tongue to deviate <em>toward</em> the injured side!</li>
        </ul>
      </div>
    `;
  }
}

function renderBloodGuide() {
  rightPanelTitle.textContent = '❤️ Full-Body Circulation';
  rightPanelBody.innerHTML = `
    ${pinFocusHtml()}
    <span class="badge">HEAD · ARMS/HANDS · HEART/LUNGS · LEGS/FEET</span>
    <p class="inspect-summary">Now shows glowing <strong>RED (oxygenated arteries)</strong> and <strong>BLUE (deoxygenated veins)</strong> flowing across the <strong>entire human body</strong> — Brain, Arms/Hands, Organs, and Legs/Feet! Click any 3D vessel label to inspect its clinical role.</p>
    <div class="info-box clinical-box">
      <h4>🩺 Clinical Pulse Points Shown</h4>
      <ul>
        <li><strong>Carotid Artery (Neck)</strong> — emergency central pulse</li>
        <li><strong>Brachial Artery (Arm)</strong> — blood pressure cuff site</li>
        <li><strong>Radial Artery (Wrist/Hand)</strong> — routine pulse rate</li>
        <li><strong>Femoral &amp; Dorsalis Pedis (Leg/Foot)</strong> — peripheral vascular assessment</li>
      </ul>
    </div>
    <div class="info-box">
      <h4>📐 Hemodynamics Formula</h4>
      <p><strong>CO = Heart Rate (HR) × Stroke Volume (SV)</strong>. Slide BPM from Sleep (55) to Exercise (140) to watch full-body blood velocity surge!</p>
    </div>
  `;
}

function renderPhysioGuide() {
  if (physioState.sub === 'muscle') {
    rightPanelTitle.textContent = '💪 Multi-Region Muscle & Bone';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">4 BODY REGIONS · CLICK 3D LABELS</span>
      <p class="inspect-summary">Switch between <strong>Arm/Elbow</strong>, <strong>Leg/Knee</strong>, <strong>Ankle/Foot</strong>, and <strong>Chest Breathing</strong> below! Every bone, muscle, and tendon is labeled directly in 3D.</p>
      <div class="info-box">
        <h4>Key Biomechanics Across the Body</h4>
        <ul>
          <li><strong>Arm/Elbow (Class 3 Lever):</strong> Biceps flexes &amp; supinates; Triceps extends.</li>
          <li><strong>Leg/Knee:</strong> Quadriceps extends knee via Patella; Hamstrings flex knee.</li>
          <li><strong>Ankle/Foot (Class 2 Lever):</strong> Calf + Achilles Tendon lift full body weight onto toes!</li>
          <li><strong>Chest Breathing:</strong> Diaphragm flattens downward + External Intercostals lift ribs (Boyle's Law).</li>
        </ul>
      </div>
    `;
  } else if (physioState.chemSub === 'gas_exchange') {
    rightPanelTitle.textContent = '🧪 Alveolar Gas Exchange';
    rightPanelBody.innerHTML = `
      <span class="badge">RESPIRATORY BIOCHEMISTRY</span>
      <p class="inspect-summary">Cyan <strong>O₂</strong> diffuses into RBCs (turning venous purple-blue into bright arterial crimson) while amber <strong>CO₂</strong> diffuses into the alveolus to be exhaled.</p>
      <div class="info-box clinical-box">
        <h4>⚗️ Core Equations</h4>
        <p style="font-family:var(--font-mono);font-size:11.5px;">Hb + 4 O₂ ⇌ Hb(O₂)₄<br/>CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻</p>
      </div>
    `;
  } else {
    rightPanelTitle.textContent = '⚡ Muscle Contraction Chemistry';
    rightPanelBody.innerHTML = `
      <span class="badge">SLIDING FILAMENT (Ca²⁺ + ATP)</span>
      <p class="inspect-summary">Press <strong>⚡ Fire Nerve Impulse</strong> to watch Action Potential → ACh → green <strong>Ca²⁺</strong> flood → gold <strong>ATP</strong> power stroke pulling Z-discs inward!</p>
      <div class="info-box mnemonic-box">
        <h4>💡 Clinical Link: Myasthenia Gravis</h4>
        <p>Autoantibodies block nicotinic ACh receptors at this neuromuscular junction, causing fatigable weakness.</p>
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
      ['sleeve_resection', '02 Sleeve'],
      ['dorsal_slit', '03 Dorsal Slit'],
      ['plastibell', '04 Plastibell'],
      ['stapler_zsr', '05 ZSR Stapler'],
    ];
    const stages = [
      [0, '1. Pre-Op'],
      [1, '2. DPNB/Bell'],
      [2, '3. Procedure'],
      [3, '4. Suture/Fire'],
      [4, '5. Healed'],
    ];
    bottomDock.innerHTML = `
      <div class="chip-grid">
        ${methods.map(([id, lbl]) => `<button class="chip-btn ${surgicalState.method === id ? 'active' : ''}" data-sm="${id}">${lbl}</button>`).join('')}
      </div>
      <div class="chip-grid">
        <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="playWalkBtn">${surgicalState.walkthroughPlaying ? '⏸ Stop Walkthrough' : '▶ Play Full Process'}</button>
        ${stages.map(([st, lbl]) => `<button class="chip-btn ${surgicalState.stage === st ? 'active' : ''}" data-st="${st}">${lbl}</button>`).join('')}
      </div>
    `;
    bottomDock.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () => {
        surgicalState.method = b.dataset.sm;
        surgicalState.walkthroughPlaying = false;
        surgicalState.stage = surgicalState.method === 'stapler_zsr' ? 2 : 0;
        activePinCard = null;
        surgicalVideo.setMethod(surgicalState.method);
        engine.surgicalMod.setParams({ method: surgicalState.method, stage: surgicalState.stage, walkthroughPlaying: false });
        renderSurgicalCircumcisionGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-st]').forEach((b) => {
      b.addEventListener('click', () => {
        surgicalState.stage = parseInt(b.dataset.st, 10);
        surgicalState.walkthroughPlaying = false;
        engine.surgicalMod.setParams({ stage: surgicalState.stage, walkthroughPlaying: false });
        renderBottomDock();
      });
    });
    document.getElementById('playWalkBtn').addEventListener('click', () => {
      surgicalState.walkthroughPlaying = !surgicalState.walkthroughPlaying;
      if (surgicalState.walkthroughPlaying) surgicalState.stage = 0;
      engine.surgicalMod.setParams({ walkthroughPlaying: surgicalState.walkthroughPlaying, stage: surgicalState.stage });
      renderBottomDock();
    });
  } else if (currentMode === 'skin_hand') {
    bottomDock.innerHTML = `
      <div class="chip-grid">
        <button class="chip-btn ${skinHandState.subMode === 'female_repro' ? 'active' : ''}" data-sh="female_repro">♀ Female Repro</button>
        <button class="chip-btn ${skinHandState.subMode === 'male_repro' ? 'active' : ''}" data-sh="male_repro">♂ Male Repro</button>
        <button class="chip-btn ${skinHandState.subMode === 'eye_3d' ? 'active' : ''}" data-sh="eye_3d">👁️ Eye</button>
        <button class="chip-btn ${skinHandState.subMode === 'ear_3d' ? 'active' : ''}" data-sh="ear_3d">👂 Ear</button>
        <button class="chip-btn ${skinHandState.subMode === 'nose_mouth_3d' ? 'active' : ''}" data-sh="nose_mouth_3d">👃 Nose &amp; Mouth</button>
        <button class="chip-btn ${skinHandState.subMode === 'skin_histology' ? 'active' : ''}" data-sh="skin_histology">🔬 Skin</button>
        <button class="chip-btn ${skinHandState.subMode === 'hand_wrist' ? 'active' : ''}" data-sh="hand_wrist">✋ Hand</button>
        <button class="chip-btn ${skinHandState.subMode === 'leg_knee' ? 'active' : ''}" data-sh="leg_knee">🦵 Leg &amp; Foot</button>
      </div>
      ${
        skinHandState.subMode === 'skin_histology'
          ? `<div class="chip-grid">
              <button class="chip-btn ${skinHandState.skinTemp === 'hot' ? 'active' : ''}" data-temp="hot">🥵 Hot (Sweating)</button>
              <button class="chip-btn ${skinHandState.skinTemp === 'normal' ? 'active' : ''}" data-temp="normal">😌 Normal 37°C</button>
              <button class="chip-btn ${skinHandState.skinTemp === 'cold' ? 'active' : ''}" data-temp="cold">🥶 Cold (Goosebumps)</button>
            </div>`
          : skinHandState.subMode === 'hand_wrist'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="carpalRelBtn">${skinHandState.carpalReleased ? '↩ Restore Ligament' : '🔪 Release Carpal Ligament'}</button>`
          : skinHandState.subMode === 'male_repro'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="maleCircBtn">${skinHandState.maleCircumcised ? '↩ Show Before Circumcision' : '✨ Show After Circumcision'}</button>`
          : ''
      }
    `;
    bottomDock.querySelectorAll('[data-temp]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.skinTemp = b.dataset.temp;
        engine.skinHandMod.setParams({ skinTemp: skinHandState.skinTemp });
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-sh]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.subMode = b.dataset.sh;
        activePinCard = null;
        engine.skinHandMod.setParams({ subMode: skinHandState.subMode, maleCircumcised: skinHandState.maleCircumcised });
        const cam = engine.skinHandMod.getCameraForSubMode && engine.skinHandMod.getCameraForSubMode(skinHandState.subMode);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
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
    const circBtn = document.getElementById('maleCircBtn');
    if (circBtn) {
      circBtn.addEventListener('click', () => {
        skinHandState.maleCircumcised = !skinHandState.maleCircumcised;
        engine.skinHandMod.setParams({ maleCircumcised: skinHandState.maleCircumcised });
        renderSkinHandGuide();
        renderBottomDock();
      });
    }
  } else if (currentMode === 'blood') {
    bottomDock.innerHTML = `
      <span class="telemetry-pill" id="teleBlood">72 BPM · CO: 5.0 L/min</span>
      <div class="slider-row" style="min-width:130px;margin-top:0;">
        <span>BPM</span>
        <input type="range" id="bpmSlider" min="45" max="180" value="${bloodState.bpm}" />
      </div>
      <div class="chip-grid">
        <button class="chip-btn" data-bpm="55">Sleep 55</button>
        <button class="chip-btn" data-bpm="72">Rest 72</button>
        <button class="chip-btn" data-bpm="140">Run 140</button>
        <button class="chip-btn" id="bloodFullBtn">🧍 Full Body</button>
        <button class="chip-btn" id="bloodHeartBtn">🔍 Heart Zoom</button>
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
    document.getElementById('bloodFullBtn').addEventListener('click', () => engine.setCameraPreset('front'));
    document.getElementById('bloodHeartBtn').addEventListener('click', () => engine.setCameraPreset('heart'));
  } else if (currentMode === 'physio') {
    bottomDock.innerHTML = `
      <div class="chip-grid">
        <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'arm' ? 'active' : ''}" data-ps="arm">💪 Arm/Elbow</button>
        <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'knee' ? 'active' : ''}" data-ps="knee">🦵 Leg/Knee</button>
        <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'ankle' ? 'active' : ''}" data-ps="ankle">🦶 Ankle/Foot</button>
        <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'breathing' ? 'active' : ''}" data-ps="breathing">🫁 Breathing</button>
        <button class="chip-btn ${physioState.sub === 'chemical' && physioState.chemSub === 'gas_exchange' ? 'active' : ''}" data-ps="gas">🧪 Lung O₂/CO₂</button>
        <button class="chip-btn ${physioState.sub === 'chemical' && physioState.chemSub === 'muscle_atp' ? 'active' : ''}" data-ps="atp">⚡ Muscle ATP</button>
      </div>
      ${
        physioState.sub === 'muscle'
          ? `<div class="slider-row" style="min-width:130px;margin-top:0;"><span>Move</span><input type="range" id="flexSlider" min="5" max="132" value="${physioState.flexionDeg}" /></div><span class="telemetry-pill" id="telePhysio">Active</span>`
          : physioState.chemSub === 'muscle_atp'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="fireImpBtn">⚡ Fire Impulse</button><span class="telemetry-pill" id="telePhysio">Ready</span>`
          : `<span class="telemetry-pill" id="telePhysio">Hb + 4 O₂ ⇌ Hb(O₂)₄</span>`
      }
    `;
    bottomDock.querySelectorAll('[data-ps]').forEach((b) => {
      b.addEventListener('click', () => {
        const v = b.dataset.ps;
        activePinCard = null;
        if (['arm', 'knee', 'ankle', 'breathing'].includes(v)) {
          physioState.sub = 'muscle';
          physioState.region = v;
          physioState.autoAnimate = true;
          engine.setPhysioSub('muscle');
          engine.muscleMod.setParams({ region: v, autoAnimate: true });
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
  if (mode === 'surgical') {
    stepBanner.textContent = data.bannerText || '';
    if (data.stage !== surgicalState.stage || data.walkthroughPlaying !== surgicalState.walkthroughPlaying) {
      surgicalState.stage = data.stage;
      surgicalState.walkthroughPlaying = data.walkthroughPlaying;
      renderBottomDock();
    }
  } else if (mode === 'blood') {
    const el = document.getElementById('teleBlood');
    if (el) el.textContent = `${data.bpm} BPM · CO: ${data.cardiacOutput} · ${data.cyclePhase}`;
  } else if (mode === 'physio') {
    const el = document.getElementById('telePhysio');
    if (!el) return;
    if (physioState.sub === 'muscle' && data.flexionDeg !== undefined) {
      el.textContent = `${data.bicepsState}`;
      const sl = document.getElementById('flexSlider');
      if (sl && physioState.autoAnimate) sl.value = data.flexionDeg;
    } else if (data.stepLabel) {
      el.textContent = data.stepLabel;
    }
  }
}

// =========================================================================
// OSCE EXAM QUIZ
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
    quizFeedback.innerHTML = `❌ You clicked <strong>${clicked ? clicked.name : 'another organ'}</strong>. Rotate 360° or use Surgical Hint!`;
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
  quizFeedback.innerHTML = `👁 Answer: <strong>${t.name}</strong> (<em>${t.latin}</em>) — highlighted on the NIH 3D Atlas!`;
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
  activePinCard = null;
  document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === newMode));
  hoverTooltip.style.display = 'none';
  stepBanner.classList.toggle('active', false);
  surgicalVideo.setVisible(newMode === 'surgical');
  if (newMode === 'surgical') {
    surgicalVideo.setMethod(surgicalState.method);
    engine.surgicalMod.setParams({ method: surgicalState.method, stage: surgicalState.stage });
  }

  engine.setMode(newMode);

  leftPanel.classList.toggle('hidden', newMode !== 'atlas');
  rightPanel.classList.toggle('hidden', newMode === 'quiz');
  quizBanner.classList.toggle('active', newMode === 'quiz');

  if (newMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
  else if (newMode === 'surgical') renderSurgicalCircumcisionGuide();
  else if (newMode === 'skin_hand') {
    engine.skinHandMod.setParams({ subMode: skinHandState.subMode, maleCircumcised: skinHandState.maleCircumcised });
    renderSkinHandGuide();
  }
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
