import { AnatomyEngine } from './engine/AnatomyEngine.js?v=18';
import { NIH_ORGANS, NIH_ORGAN_LIST, NIH_SYSTEMS } from './data/nihCatalog.js?v=14';
import { MEDICAL_EXAM_60 } from './data/medicalExamBank.js?v=14';
import { SurgicalVideoPlayer } from './ui/surgicalVideoPlayer.js?v=14';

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

// Quiz DOM (60-Question Oxbridge / Top-10 Medical School Exam)
const quizBanner = document.getElementById('quizBanner');
const quizProgress = document.getElementById('quizProgress');
const quizScoreEl = document.getElementById('quizScore');
const quizTimerEl = document.getElementById('quizTimer');
const quizCategoryEl = document.getElementById('quizCategory');
const quizPrompt = document.getElementById('quizPrompt');
const quizOptionsEl = document.getElementById('quizOptions');
const quizFeedback = document.getElementById('quizFeedback');

// State
let currentMode = 'atlas';
let isDark = false;
let labelMode = 'clean'; // 'clean' | 'dots' | 'off'
let autoSpin = false;
let activePinCard = null; // { title, fn } when user clicks ANY 3D pin label!

let quizDeck = [...MEDICAL_EXAM_60];
let quizFilter = 'all';
let quizIndex = 0;
let quizScore = 0;
let quizAttempted = 0;
let quizStreak = 0;
let quizAnswered = false;
let quizSeconds = 0;
let quizTimerHandle = null;

const boneState = { subMode: 'full_skeleton', showOutline: false, view: 'anterior' };
const surgicalState = { method: 'stapler_zsr', stage: 2, walkthroughPlaying: false, videoOpen: false };
const skinHandState = { subMode: 'female_repro', carpalReleased: false, maleCircumcised: false, skinTemp: 'hot' };
const bloodState = { bpm: 72, cutaway: false, playing: true };
const physioState = { sub: 'muscle', region: 'arm', flexionDeg: 50, autoAnimate: true, chemSub: 'gas_exchange' };

const surgicalVideo = new SurgicalVideoPlayer(document.getElementById('surgicalVideoCard'), () => {
  surgicalState.videoOpen = false;
  if (currentMode === 'surgical') {
    renderSurgicalCircumcisionGuide();
    renderBottomDock();
  }
});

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
  else if (currentMode === 'skeleton') renderBoneSkeletonGuide();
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

function renderBoneSkeletonGuide() {
  if (boneState.subMode === 'full_skeleton') {
    rightPanelTitle.textContent = '🦴 Human Skeletal System (206 Bones)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">AXIAL (80) + APPENDICULAR (126) = 206 BONES</span>
      <p class="inspect-summary">Complete 3D articulated human skeleton! Switch between <strong>Anterior</strong> &amp; <strong>Posterior</strong> views below, toggle the body outline, or switch to <strong>Long Bone Cutaway</strong> &amp; <strong>Microscopic Osteon</strong>.</p>
      <div class="info-box clinical-box">
        <h4>📐 206-Bone Exam Breakdown</h4>
        <ul>
          <li><strong>Axial Skeleton (80):</strong> Skull (22) + Ear Ossicles (6) + Hyoid (1) + Vertebral Column (26: C7·T12·L5·Sacrum·Coccyx) + Sternum (1) + 12 Pairs of Ribs (24).</li>
          <li><strong>Appendicular Skeleton (126):</strong> Shoulder Girdle (4: Clavicles + Scapulae) + Upper Limbs (60) + Pelvic Girdle (2) + Lower Limbs (60).</li>
        </ul>
      </div>
      <div class="info-box mnemonic-box">
        <h4>💡 High-Yield Osteology Mnemonics</h4>
        <ul>
          <li><strong>Spine Counts:</strong> <em>"Breakfast at 7 (C), Lunch at 12 (T), Dinner at 5 (L)"</em>.</li>
          <li><strong>#1 Fractured Bone:</strong> Clavicle (collarbone — middle third).</li>
          <li><strong>Longest &amp; Strongest Bone:</strong> Femur · <strong>Largest Sesamoid:</strong> Patella.</li>
        </ul>
      </div>
    `;
  } else if (boneState.subMode === 'skull_bones') {
    rightPanelTitle.textContent = '💀 Skull Bones (22 Bones)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">8 CRANIAL BONES + 14 FACIAL BONES</span>
      <p class="inspect-summary">Color-coded 3D human skull showing every individual cranial &amp; facial bone: <strong>Frontal, Parietal, Occipital, Temporal, Sphenoid, Nasal, Zygomatic, Maxilla &amp; Mandible</strong>!</p>
      <div class="info-box mnemonic-box">
        <h4>💡 Cranial Bones Mnemonic ("PEST OF 6")</h4>
        <ul>
          <li><strong>P</strong>arietal (×2) · <strong>E</strong>thmoid · <strong>S</strong>phenoid · <strong>T</strong>emporal (×2) · <strong>O</strong>ccipital · <strong>F</strong>rontal = 8 Cranial Bones!</li>
          <li><strong>Pterion Warning:</strong> Thin temple H-junction overlies the <strong>Middle Meningeal Artery</strong> → blunt trauma causes lens-shaped Epidural Hematoma!</li>
        </ul>
      </div>
    `;
  } else if (boneState.subMode === 'spine_pelvis') {
    rightPanelTitle.textContent = '🦴 Vertebral Column & Pelvis';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">33 VERTEBRAE + PELVIC GIRDLE</span>
      <p class="inspect-summary">Color-coded spine &amp; hipbones: <strong>Cervical (Blue · 7)</strong>, <strong>Thoracic (Gold · 12)</strong>, <strong>Lumbar (Coral · 5)</strong>, <strong>Sacrum/Coccyx</strong>, and <strong>Ilium · Ischium · Pubis</strong>!</p>
      <div class="info-box clinical-box">
        <h4>🏥 Essential Spine &amp; Pelvis Landmarks</h4>
        <ul>
          <li><strong>Lumbar Puncture:</strong> Performed safely at <strong>L3–L4 or L4–L5</strong> (level with the top of the Iliac Crests — below the L1–L2 spinal cord end!).</li>
          <li><strong>Male vs. Female Pelvis:</strong> Female pelvis has a wider subpubic angle (&gt;90°), broader pelvic inlet &amp; lighter iliac wings for childbirth.</li>
        </ul>
      </div>
    `;
  } else if (boneState.subMode === 'ribcage_shoulder') {
    rightPanelTitle.textContent = '🦴 Ribcage & Shoulder Girdle';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">STERNUM · 12 PAIRS OF RIBS · CLAVICLE · SCAPULA</span>
      <p class="inspect-summary">Color-coded thoracic cage showing <strong>True Ribs (1–7)</strong>, <strong>False Ribs (8–10 · Gold)</strong>, <strong>Floating Ribs (11–12 · Coral)</strong>, <strong>Costal Cartilage</strong>, <strong>Sternum</strong>, <strong>Clavicle</strong> &amp; <strong>Scapula</strong>!</p>
      <div class="info-box clinical-box">
        <h4>🩺 Chest Wall Exam Pearls</h4>
        <ul>
          <li><strong>Sternal Angle (Angle of Louis):</strong> Marks Rib 2 &amp; T4–T5 (tracheal bifurcation + aortic arch!).</li>
          <li><strong>Chest Tube Safety:</strong> Always insert <em>above</em> the upper edge of a rib to avoid the neurovascular bundle (VAN: Vein–Artery–Nerve) tucked under the lower rib groove!</li>
        </ul>
      </div>
    `;
  } else if (boneState.subMode === 'hand_bones') {
    rightPanelTitle.textContent = '✋ Hand & Wrist Bones (27 Bones)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">8 CARPALS · 5 METACARPALS · 14 PHALANGES</span>
      <p class="inspect-summary">Color-coded 27-bone hand skeleton with all <strong>8 individual Carpal wrist bones</strong>, <strong>5 Coral Metacarpals</strong>, and <strong>14 Phalanges</strong> (Proximal Amber, Middle Lavender, Distal Teal)!</p>
      <div class="info-box mnemonic-box">
        <h4>💡 All 8 Carpal Bones Mnemonic</h4>
        <p><strong>"Some Lovers Try Positions That They Can't Handle":</strong><br/>
        <em>Proximal:</em> <strong>S</strong>caphoid · <strong>L</strong>unate · <strong>T</strong>riquetrum · <strong>P</strong>isiform<br/>
        <em>Distal:</em> <strong>T</strong>rapezium · <strong>T</strong>rapezoid · <strong>C</strong>apitate · <strong>H</strong>amate!</p>
      </div>
    `;
  } else if (boneState.subMode === 'foot_bones') {
    rightPanelTitle.textContent = '🦶 Foot Skeleton (26 Bones)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">7 TARSALS · 5 METATARSALS · 14 PHALANGES</span>
      <p class="inspect-summary">Color-coded anatomical breakdown of all <strong>26 human foot bones</strong>: Tarsals (Ivory), Metatarsals (Coral-Pink), Proximal Phalanges (Amber), Middle Phalanges (Lavender), and Distal Phalanges (Teal)!</p>
      <div class="info-box mnemonic-box">
        <h4>💡 Classic Tarsal Mnemonic ("Tiger Cubs Need MILC")</h4>
        <ul>
          <li><strong>T</strong>alus · <strong>C</strong>alcaneus · <strong>N</strong>avicular · <strong>M</strong>edial / <strong>I</strong>ntermediate / <strong>L</strong>ateral Cuneiforms · <strong>C</strong>uboid!</li>
        </ul>
      </div>
      <div class="info-box clinical-box">
        <h4>🏥 High-Yield Foot Fracture &amp; Joint Pearls</h4>
        <ul>
          <li><strong>Lisfranc Joint (Red Tarsometatarsal Line):</strong> Midfoot ligament injury causes arch collapse — easily missed on X-ray!</li>
          <li><strong>Jones Fracture:</strong> Base of the 5th Metatarsal (poor blood supply → slow healing).</li>
          <li><strong>Hallux (Big Toe):</strong> Has ONLY 2 phalanges (Proximal + Distal — no middle phalanx!).</li>
        </ul>
      </div>
    `;
  } else if (boneState.subMode === 'long_bone') {
    rightPanelTitle.textContent = '🦴 Long Bone Cutaway (Femur)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">EPIPHYSIS · METAPHYSIS · DIAPHYSIS</span>
      <p class="inspect-summary">Longitudinal cutaway of a human <strong>Femur</strong> showing hyaline Articular Cartilage, Spongy Bone, Red &amp; Yellow Bone Marrow, Epiphyseal Growth Line, Endosteum, Periosteum &amp; Nutrient Artery!</p>
      <div class="info-box clinical-box">
        <h4>🩸 Red vs. Yellow Bone Marrow (Exam Favorite!)</h4>
        <ul>
          <li><strong>Red Bone Marrow (Spongy Bone):</strong> Active blood factory (hematopoiesis — produces RBCs, WBCs &amp; platelets in epiphyses, sternum, pelvis &amp; vertebrae).</li>
          <li><strong>Yellow Bone Marrow (Medullary Cavity):</strong> Adipose fat reserve inside adult long-bone shafts (can convert back to red marrow in severe anemia!).</li>
          <li><strong>Epiphyseal Plate → Line:</strong> Cartilage growth plate allows kids to grow taller; fractures here (Salter-Harris) can stunt growth!</li>
        </ul>
      </div>
    `;
  } else {
    rightPanelTitle.textContent = '🔬 Microscopic Bone (Osteon / Haversian)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">COMPACT (CORTICAL) VS. SPONGY BONE</span>
      <p class="inspect-summary">Magnified cortical bone wedge showing a telescoping <strong>Osteon (Haversian System)</strong> with concentric <strong>Lamellae</strong>, <strong>Osteocytes &amp; Canaliculi</strong>, central <strong>Haversian Canal</strong>, horizontal <strong>Volkmann's Canals</strong>, and inner <strong>Spongy Bone</strong>!</p>
      <div class="info-box clinical-box">
        <h4>🧫 3 Key Bone Cells (OSCE Classic!)</h4>
        <ul>
          <li><strong>OsteoBLASTS ("Build"):</strong> Lay down fresh collagen &amp; calcium hydroxyapatite matrix.</li>
          <li><strong>OsteoCLASTS ("Chew / Crush"):</strong> Large multinucleated cells resorbing bone under PTH control to release Ca²⁺.</li>
          <li><strong>OsteoCYTES ("Maintain"):</strong> Mature bone cells living in lacunae, talking via tiny <strong>Canaliculi</strong> tunnels!</li>
        </ul>
      </div>
      <div class="info-box">
        <h4>🏥 Clinical Links</h4>
        <ul>
          <li><strong>Osteoporosis:</strong> Osteoclast resorption &gt; Osteoblast building → porous fragile trabeculae (hip/spine fractures).</li>
          <li><strong>Rickets / Osteomalacia:</strong> Vitamin D deficiency → soft poorly mineralized bone.</li>
        </ul>
      </div>
    `;
  }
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
      title: '04 · Plastibell Open-Ring Clamp (Pediatric / Sutureless)',
      steps: [
        'Make a small dorsal slit so the correctly sized open-ended clear Plastibell ring slides over the glans (keeping the urethral meatus open for urination!).',
        'Pull foreskin neatly over the Plastibell groove and tie a braided silk ligature tightly inside the groove.',
        'Trim excess skin beyond the suture & snap off the flat paddle handle — zero stitches needed; the ring drops off naturally in 3–10 days. (Similar modern clamp devices for adults include the 2-piece ShangRing & SmartKlamp!)',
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
    <span class="badge">NHS UK / BAUS / WHO PROTOCOL · EDUCATIONAL ONLY</span>
    <div class="inspect-title" style="font-size:15.5px;margin-bottom:6px;">${m.title}</div>

    <div class="action-row" style="margin-bottom:10px;">
      <button class="btn btn-primary" id="panelToggleVidBtn">${surgicalState.videoOpen ? '✕ Close Animated Video' : '🎬 Watch Animated Video'}</button>
    </div>

    <div class="info-box clinical-box">
      <h4>🩺 Why &amp; When Do You Need Circumcision?</h4>
      <ul>
        <li><strong>✅ Medical Reasons (When Needed):</strong>
          (1) <strong>Pathological Phimosis</strong> (tight scarred foreskin that won't retract, causing pain, ballooning on urination, or UTIs);
          (2) <strong>Paraphimosis (Emergency!)</strong> (foreskin trapped behind glans cutting off blood flow);
          (3) <strong>Recurrent Balanitis / Balanoposthitis</strong> (repeated painful infections);
          (4) <strong>Lichen Sclerosus / BXO</strong> (chronic white scarring).</li>
        <li><strong>❌ When You Do NOT Need It:</strong> A healthy, easily retractable foreskin with normal washing does <strong>NOT</strong> medically need circumcision. <em>(Note: tight foreskin in babies/young boys is normal physiological development!)</em></li>
        <li><strong>🌍 Preventive &amp; Cultural:</strong> Performed culturally/religiously (e.g., <em>Sunat / Khatan</em> in Malaysia) or preventively (WHO notes lower HIV transmission risk in high-prevalence regions, lower HPV/HSV-2/infant UTI, and very low penile cancer risk).</li>
      </ul>
    </div>

    <div class="info-box mnemonic-box">
      <h4>⚡ Does Circumcision Affect Sensitivity? (Evidence-Based!)</h4>
      <ul>
        <li><strong>Short Answer — NO Significant Loss of Overall Pleasure:</strong> Large systematic reviews (&gt;40,000 men) and quantitative sensory testing (<em>Journal of Urology</em>, Bossio et al.) find <strong>no statistically significant drop in glans sensitivity, sexual satisfaction, orgasm, or erectile function</strong> once healed.</li>
        <li><strong>Weeks 1–4 Temporary Hypersensitivity:</strong> Right after surgery, the uncovered glans feels <em>extra</em> sensitive against clothing — this naturally settles in 2–4 weeks as the outer surface gently adapts.</li>
        <li><strong>Anatomical Nuance:</strong> The removed foreskin flap contains fine-touch Meissner's receptors &amp; gliding skin mobility, so that flap is gone, while glans sensation stays intact. Proper technique (preserving the <strong>5 mm mucosal cuff</strong> &amp; protecting the frenulum) prevents tightness or discomfort!</li>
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

  const vBtn = document.getElementById('panelToggleVidBtn');
  if (vBtn) {
    vBtn.addEventListener('click', () => toggleSurgicalVideo());
  }
}

function toggleSurgicalVideo(forceVal = null) {
  surgicalState.videoOpen = forceVal === null ? !surgicalState.videoOpen : forceVal;
  if (surgicalState.videoOpen) {
    surgicalVideo.setMethod(surgicalState.method);
  }
  surgicalVideo.setVisible(surgicalState.videoOpen);
  if (currentMode === 'surgical') {
    renderSurgicalCircumcisionGuide();
    renderBottomDock();
  }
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

  if (currentMode === 'skeleton') {
    bottomDock.innerHTML = `
      <div class="chip-grid">
        <button class="chip-btn ${boneState.subMode === 'full_skeleton' ? 'active' : ''}" data-bs="full_skeleton">🦴 Full (206)</button>
        <button class="chip-btn ${boneState.subMode === 'skull_bones' ? 'active' : ''}" data-bs="skull_bones">💀 Skull (22)</button>
        <button class="chip-btn ${boneState.subMode === 'spine_pelvis' ? 'active' : ''}" data-bs="spine_pelvis">🦴 Spine &amp; Pelvis</button>
        <button class="chip-btn ${boneState.subMode === 'ribcage_shoulder' ? 'active' : ''}" data-bs="ribcage_shoulder">🦴 Ribcage</button>
        <button class="chip-btn ${boneState.subMode === 'hand_bones' ? 'active' : ''}" data-bs="hand_bones">✋ Hand (27)</button>
        <button class="chip-btn ${boneState.subMode === 'foot_bones' ? 'active' : ''}" data-bs="foot_bones">🦶 Foot (26)</button>
        <button class="chip-btn ${boneState.subMode === 'long_bone' ? 'active' : ''}" data-bs="long_bone">🦴 Femur Cut</button>
        <button class="chip-btn ${boneState.subMode === 'osteon' ? 'active' : ''}" data-bs="osteon">🔬 Osteon</button>
      </div>
      ${
        boneState.subMode === 'full_skeleton'
          ? `<div class="chip-grid">
              <button class="chip-btn ${boneState.view === 'anterior' ? 'active' : ''}" data-bv="anterior">Anterior</button>
              <button class="chip-btn ${boneState.view === 'lateral' ? 'active' : ''}" data-bv="lateral">Lateral</button>
              <button class="chip-btn ${boneState.view === 'posterior' ? 'active' : ''}" data-bv="posterior">Posterior</button>
              <button class="chip-btn ${boneState.showOutline ? 'active' : ''}" id="boneOutlineBtn">👻 Outline</button>
            </div>`
          : ''
      }
    `;
    bottomDock.querySelectorAll('[data-bs]').forEach((b) => {
      b.addEventListener('click', () => {
        boneState.subMode = b.dataset.bs;
        boneState.view = 'anterior';
        activePinCard = null;
        engine.boneMod.setParams({ subMode: boneState.subMode });
        const cam = engine.boneMod.getCameraForSubMode(boneState.subMode, 'anterior');
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        renderBoneSkeletonGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-bv]').forEach((b) => {
      b.addEventListener('click', () => {
        boneState.view = b.dataset.bv;
        const cam = engine.boneMod.getCameraForSubMode('full_skeleton', boneState.view);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.5);
        renderBottomDock();
      });
    });
    const outBtn = document.getElementById('boneOutlineBtn');
    if (outBtn) {
      outBtn.addEventListener('click', () => {
        boneState.showOutline = !boneState.showOutline;
        engine.boneMod.setParams({ showOutline: boneState.showOutline });
        renderBottomDock();
      });
    }
  } else if (currentMode === 'surgical') {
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
        <button class="chip-btn ${surgicalState.videoOpen ? 'active' : ''}" id="dockVidBtn">${surgicalState.videoOpen ? '✕ Hide Video' : '🎬 Watch Video'}</button>
      </div>
      <div class="chip-grid">
        <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="playWalkBtn">${surgicalState.walkthroughPlaying ? '⏸ Stop Walkthrough' : '▶ Play 3D Steps'}</button>
        ${stages.map(([st, lbl]) => `<button class="chip-btn ${surgicalState.stage === st ? 'active' : ''}" data-st="${st}">${lbl}</button>`).join('')}
      </div>
    `;
    bottomDock.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () => {
        surgicalState.method = b.dataset.sm;
        surgicalState.walkthroughPlaying = false;
        surgicalState.stage = surgicalState.method === 'stapler_zsr' ? 2 : 0;
        activePinCard = null;
        if (surgicalState.videoOpen) surgicalVideo.setMethod(surgicalState.method);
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
    document.getElementById('dockVidBtn').addEventListener('click', () => toggleSurgicalVideo());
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
// 60-QUESTION OXBRIDGE / TOP-10 MEDICAL SCHOOL OSCE & SBA EXAM ENGINE
// =========================================================================
function updateQuizScoreLine() {
  const pct = quizAttempted > 0 ? Math.round((quizScore / (quizAttempted * 10)) * 100) : 0;
  quizScoreEl.textContent = `Score: ${quizScore} (${pct}%) · Streak: ${quizStreak} 🔥`;
}

function startQuizTimer() {
  stopQuizTimer();
  quizTimerHandle = setInterval(() => {
    quizSeconds += 1;
    const mm = String(Math.floor(quizSeconds / 60)).padStart(2, '0');
    const ss = String(quizSeconds % 60).padStart(2, '0');
    quizTimerEl.textContent = `⏱ ${mm}:${ss}`;
  }, 1000);
}

function stopQuizTimer() {
  if (quizTimerHandle) {
    clearInterval(quizTimerHandle);
    quizTimerHandle = null;
  }
}

function rebuildQuizDeck(filter = quizFilter, doShuffle = false) {
  quizFilter = filter;
  quizDeck =
    filter === 'spotter'
      ? MEDICAL_EXAM_60.filter((q) => q.type === 'spotter')
      : filter === 'sba'
      ? MEDICAL_EXAM_60.filter((q) => q.type === 'sba')
      : [...MEDICAL_EXAM_60];
  if (doShuffle) {
    for (let i = quizDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [quizDeck[i], quizDeck[j]] = [quizDeck[j], quizDeck[i]];
    }
  }
  quizIndex = 0;
  loadOsceStation();
}

function loadOsceStation() {
  const q = quizDeck[quizIndex];
  if (!q) return;
  quizAnswered = false;
  quizProgress.textContent = `Question ${quizIndex + 1} / ${quizDeck.length}`;
  updateQuizScoreLine();
  quizCategoryEl.textContent =
    q.type === 'spotter'
      ? `${q.category.toUpperCase()} · 🎯 3D SPOTTER (CLICK ORGAN ON ATLAS!)`
      : `${q.category.toUpperCase()} · 📝 OXBRIDGE CLINICAL SBA`;
  quizPrompt.textContent = `Q${q.id}. ${q.prompt}`;
  quizFeedback.className = 'quiz-feedback';
  quizFeedback.textContent = '';

  if (q.type === 'sba') {
    const letters = ['A', 'B', 'C', 'D'];
    quizOptionsEl.innerHTML = q.options
      .map(
        (opt, idx) =>
          `<button class="quiz-opt-btn" data-qopt="${idx}"><strong>${letters[idx]}.</strong> ${opt}</button>`
      )
      .join('');
    quizOptionsEl.querySelectorAll('[data-qopt]').forEach((btn) => {
      btn.addEventListener('click', () => handleSbaAnswer(parseInt(btn.dataset.qopt, 10)));
    });
  } else {
    quizOptionsEl.innerHTML = `<div class="info-box" style="margin-bottom:0;font-size:11.8px;">👆 Rotate the <strong>3D Human Body</strong> on the left and <strong>click the target organ directly</strong>!</div>`;
    engine.selectOrgan(null);
    engine.atlasMod.resetAll();
    const isBack = q.targetId === 'spinal_cord' || q.targetId.includes('kidney');
    engine.flyTo(isBack ? [-0.28, 0.25, -1.95] : [0.35, 0.25, 1.95], [0.22, 0.14, -0.02], 0.45);
  }
}

function handleSbaAnswer(choiceIdx) {
  if (quizAnswered) return;
  const q = quizDeck[quizIndex];
  if (!q || q.type !== 'sba') return;
  quizAnswered = true;
  quizAttempted += 1;
  const btns = quizOptionsEl.querySelectorAll('[data-qopt]');
  btns.forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add('correct');
    else if (i === choiceIdx && choiceIdx !== q.answer) b.classList.add('wrong');
  });

  if (choiceIdx === q.answer) {
    quizScore += 10;
    quizStreak += 1;
    quizFeedback.className = 'quiz-feedback ok';
    quizFeedback.innerHTML = `✅ <strong>Correct!</strong> ${q.explanation}`;
  } else {
    quizStreak = 0;
    quizFeedback.className = 'quiz-feedback err';
    quizFeedback.innerHTML = `❌ <strong>Incorrect.</strong> ${q.explanation}`;
  }
  updateQuizScoreLine();
}

function handleOsceAnswer(organId) {
  if (quizAnswered) return;
  const q = quizDeck[quizIndex];
  if (!q || q.type !== 'spotter') return;
  const target = NIH_ORGANS[q.targetId];
  const clicked = NIH_ORGANS[organId];

  if (organId === q.targetId) {
    quizAnswered = true;
    quizAttempted += 1;
    quizScore += 10;
    quizStreak += 1;
    updateQuizScoreLine();
    quizFeedback.className = 'quiz-feedback ok';
    quizFeedback.innerHTML = `✅ <strong>Correct! ${target.name}</strong> (<em>${target.latin}</em>). ${q.explanation}`;
    engine.selectOrgan(q.targetId, null, true);
  } else {
    quizStreak = 0;
    updateQuizScoreLine();
    quizFeedback.className = 'quiz-feedback err';
    quizFeedback.innerHTML = `❌ You clicked <strong>${clicked ? clicked.name : 'another organ'}</strong>. Rotate 360° or tap 💡 Hint!`;
  }
}

document.getElementById('quizFilterRow').addEventListener('click', (e) => {
  const fBtn = e.target.closest('[data-qf]');
  if (fBtn) {
    document.querySelectorAll('#quizFilterRow [data-qf]').forEach((b) => b.classList.remove('active'));
    fBtn.classList.add('active');
    rebuildQuizDeck(fBtn.dataset.qf, false);
  }
});
document.getElementById('quizShuffleBtn').addEventListener('click', () => rebuildQuizDeck(quizFilter, true));
document.getElementById('quizPrevBtn').addEventListener('click', () => {
  quizIndex = (quizIndex - 1 + quizDeck.length) % quizDeck.length;
  loadOsceStation();
});
document.getElementById('quizHintBtn').addEventListener('click', () => {
  const q = quizDeck[quizIndex];
  if (!q) return;
  quizFeedback.className = 'quiz-feedback hint';
  quizFeedback.textContent = `💡 Hint: ${q.hint}`;
});
document.getElementById('quizRevealBtn').addEventListener('click', () => {
  const q = quizDeck[quizIndex];
  if (!q) return;
  quizAnswered = true;
  quizStreak = 0;
  updateQuizScoreLine();
  quizFeedback.className = 'quiz-feedback hint';
  if (q.type === 'spotter') {
    const t = NIH_ORGANS[q.targetId];
    quizFeedback.innerHTML = `👁 Answer: <strong>${t.name}</strong> (<em>${t.latin}</em>) — ${q.explanation}`;
    engine.selectOrgan(q.targetId, null, true);
  } else {
    const letters = ['A', 'B', 'C', 'D'];
    quizOptionsEl.querySelectorAll('[data-qopt]').forEach((b, i) => {
      b.disabled = true;
      if (i === q.answer) b.classList.add('correct');
    });
    quizFeedback.innerHTML = `👁 Correct Answer: <strong>${letters[q.answer]}</strong> — ${q.explanation}`;
  }
});
document.getElementById('quizNextBtn').addEventListener('click', () => {
  quizIndex = (quizIndex + 1) % quizDeck.length;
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

  // Circumcision video stays CLOSED until the user clicks "Watch Video" (never pops up uninvited!)
  if (newMode !== 'surgical') {
    surgicalState.videoOpen = false;
    surgicalVideo.setVisible(false);
  } else {
    surgicalState.videoOpen = false;
    surgicalVideo.setVisible(false);
    engine.surgicalMod.setParams({ method: surgicalState.method, stage: surgicalState.stage });
  }

  if (newMode !== 'quiz') stopQuizTimer();

  engine.setMode(newMode);

  leftPanel.classList.toggle('hidden', newMode !== 'atlas');
  rightPanel.classList.toggle('hidden', newMode === 'quiz');
  quizBanner.classList.toggle('active', newMode === 'quiz');

  if (newMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
  else if (newMode === 'skeleton') {
    engine.boneMod.setParams({ subMode: boneState.subMode, showOutline: boneState.showOutline });
    renderBoneSkeletonGuide();
  }
  else if (newMode === 'surgical') renderSurgicalCircumcisionGuide();
  else if (newMode === 'skin_hand') {
    engine.skinHandMod.setParams({ subMode: skinHandState.subMode, maleCircumcised: skinHandState.maleCircumcised });
    renderSkinHandGuide();
  }
  else if (newMode === 'blood') renderBloodGuide();
  else if (newMode === 'physio') renderPhysioGuide();
  else if (newMode === 'quiz') {
    quizSeconds = 0;
    quizTimerEl.textContent = '⏱ 00:00';
    startQuizTimer();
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
