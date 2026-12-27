import { AnatomyEngine } from './engine/AnatomyEngine.js?v=54';
import { NIH_ORGANS, NIH_ORGAN_LIST, NIH_SYSTEMS } from './data/nihCatalog.js?v=14';
import { MEDICAL_EXAM_60 } from './data/medicalExamBank.js?v=19';
import { BM_SYSTEMS, BM_ORGANS, UI_LABELS, STUDY_UNITS, MEDICAL_RANKS, CLINICAL_QUICK_NOTES, MODULE_QUICK_NOTES } from './data/i18nGlossary.js?v=54';
import { lookupStructureInfo } from './data/structureFunctions.js?v=40';
import { MUSCLE_OIIA_BANK } from './data/muscleOiiaData.js?v=51';
import { CRANIAL_NERVES_12 } from './data/cranialNervesData.js?v=42';
import { ORTHO_FRACTURES, HAND_NERVES, SKIN_BURNS, NAIL_SIGNS, ABG_CASES, GI_QUADRANTS, DERMATOME_REFLEXES } from './data/clinicalLabsData.js?v=54';
import { POCUS_VIEWS, POCUS_VIEW_LIST, AHA_17_SEGMENTS, CORONARY_PRESETS, POCUS_QUIZ_BANK } from './data/cardiacPocusData.js?v=54';
import { SurgicalVideoPlayer } from './ui/surgicalVideoPlayer.js?v=14';
import { RadiologySliceViewer, RADIOLOGY_PROFILES } from './ui/radiologySliceViewer.js?v=53';
import { HEART_MURMURS, HeartSoundPlayer, drawPhonocardiogram } from './ui/heartSoundPlayer.js?v=47';

const stethoscope = new HeartSoundPlayer();

// === DOM ===
const viewport = document.getElementById('viewport');
const hoverTooltip = document.getElementById('hoverTooltip');
const quickStudyCard = document.getElementById('quickStudyCard');
const radiologyTray = document.getElementById('radiologyTray');
const reopenPacsBtn = document.getElementById('reopenPacsBtn');
const maleUrologyShell = document.getElementById('maleUrologyShell');
const maleUrologyFrame = document.getElementById('maleUrologyFrame');
let maleUrologyLoaded = false;
let maleUrologyTargetTab = 'pelvis';

function postToMaleUrology(payload) {
  try {
    maleUrologyFrame?.contentWindow?.postMessage(payload, '*');
  } catch {}
}

function openMaleUrology(subTab = null) {
  if (subTab) maleUrologyTargetTab = subTab;
  switchMode('male_urology');
}

// Listen for embedded Male Urology iframe jumping to the 5-Method 3D Surgical Video & Steps walkthrough
window.addEventListener('message', (ev) => {
  if (ev.data && ev.data.type === 'anatolab-open-surgical') {
    switchMode('surgical');
  }
});

// Dynamically measure topbar height so panels, float-bar & reopen pills NEVER clip behind a wrapped navbar!
const syncTopbarHeight = () => {
  const tb = document.querySelector('.topbar');
  if (!tb) return;
  const h = Math.ceil(tb.getBoundingClientRect().bottom);
  document.documentElement.style.setProperty('--topbar-h', `${h}px`);
};
syncTopbarHeight();
window.addEventListener('resize', syncTopbarHeight);
if (typeof ResizeObserver !== 'undefined') {
  const tbEl = document.querySelector('.topbar');
  if (tbEl) new ResizeObserver(syncTopbarHeight).observe(tbEl);
}
const loadPill = document.getElementById('loadPill');
const loadText = document.getElementById('loadText');
const stepBanner = document.getElementById('stepBanner');
const atlasFloatBar = document.getElementById('atlasFloatBar');
const view3dBtn = document.getElementById('view3dBtn');
const viewSliceBtn = document.getElementById('viewSliceBtn');
const viewXrayBtn = document.getElementById('viewXrayBtn');
const compareToggleBtn = document.getElementById('compareToggleBtn');
const quizViewBtn = document.getElementById('quizViewBtn');
const modeTabs = document.getElementById('modeTabs');
const leftPanel = document.getElementById('leftPanel');
const rightPanel = document.getElementById('rightPanel');
const leftPanelTitle = document.getElementById('leftPanelTitle');
const rightPanelTitle = document.getElementById('rightPanelTitle');
const rightPanelBody = document.getElementById('rightPanelBody');
const reopenLeftBtn = document.getElementById('reopenLeftBtn');
const reopenRightBtn = document.getElementById('reopenRightBtn');
const systemList = document.getElementById('systemList');
const bottomDock = document.getElementById('bottomDock');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const labelsToggleBtn = document.getElementById('labelsToggleBtn');
const spinToggleBtn = document.getElementById('spinToggleBtn');
const langToggleBtn = document.getElementById('langToggleBtn');
const searchModal = document.getElementById('searchModal');
const globalSearchInput = document.getElementById('globalSearchInput');
const searchResultsEl = document.getElementById('searchResults');
const onboardCard = document.getElementById('onboardCard');

// Quiz & Study Path DOM
const quizBanner = document.getElementById('quizBanner');
const quizModeBadge = document.getElementById('quizModeBadge');
const quizPathHub = document.getElementById('quizPathHub');
const quizRunnerView = document.getElementById('quizRunnerView');
const quizProgress = document.getElementById('quizProgress');
const quizScoreEl = document.getElementById('quizScore');
const quizTimerEl = document.getElementById('quizTimer');
const quizCategoryEl = document.getElementById('quizCategory');
const quizPrompt = document.getElementById('quizPrompt');
const quizOptionsEl = document.getElementById('quizOptions');
const quizFeedback = document.getElementById('quizFeedback');

// State
let currentMode = 'atlas';
let lang = 'en'; // 'en' | 'bm'
let isDark = false;
let labelMode = 'clean'; // 'clean' | 'dots' | 'off'
let autoSpin = false;
let activePinCard = null;
let sliceViewActive = false;
let sliceActiveAxis = 'axial'; // 'axial' | 'sagittal' | 'coronal'
const compareState = { active: false, organA: 'heart', organB: 'kidney_left' };

// Persistent Study Progress (localStorage — zero login needed!)
function loadProgress() {
  try {
    const raw = localStorage.getItem('anatolab_progress_v4');
    if (raw) return JSON.parse(raw);
  } catch {}
  return { xp: 0, masteredIds: [], bestSpeed: 0, dailyDoneDate: '' };
}
function saveProgress() {
  try {
    localStorage.setItem('anatolab_progress_v4', JSON.stringify(studyProg));
  } catch {}
}
const studyProg = loadProgress();

let quizDeck = [...MEDICAL_EXAM_60];
let quizFilter = 'all';
let quizRunType = 'all'; // 'all' | 'unit' | 'daily' | 'speed'
let quizIndex = 0;
let quizScore = 0;
let quizAttempted = 0;
let quizStreak = 0;
let quizAnswered = false;
let quizSeconds = 0;
let quizCountdown = 60;
let quizTimerHandle = null;

const boneState = { subMode: 'full_skeleton', showOutline: false, view: 'anterior', cutaway: true };
const nervousState = { subMode: 'brain_3d', glassCortex: false, demyelinated: false, playing: true };
const surgicalState = { method: 'stapler_zsr', stage: 2, walkthroughPlaying: false, videoOpen: false };
const skinHandState = { subMode: 'female_repro', carpalReleased: false, maleCircumcised: false, skinTemp: 'hot', showMuscles: true, embryoWeek: 1, embryoPlaying: true, spermFocus: 'overview', spermPlaying: true, nailDigit: 'hand', nailExploded: true, hairDamaged: false, hairGoosebumps: false, eyeMode: 'gaze', eyeGaze: 'center', eyePalsy: 'normal', eyeOiiaKey: 'lateral_rectus' };
const bloodState = {
  bpm: 72,
  cutaway: false,
  playing: true,
  viewMode: 'circulation',
  rhythm: 'sinus',
  pocusView: 'plax',
  pocusTerritory: 'normal',
  pocusAltImg: false,
  pocusInvert: false,
  pocusSelectedSeg: null,
  pocusQuizIdx: 0,
};
const ecgHistory = new Array(80).fill(0);
const physioState = {
  sub: 'digestive',
  region: 'arm',
  flexionDeg: 50,
  autoAnimate: true,
  gaitMode: 'cycle',
  muscleOiiaKey: 'gastroc_soleus',
  chemSub: 'gas_exchange',
  digestSub: 'gi_tract',
  digestPlaying: true,
  celiacAtrophy: false,
  cckMeal: false,
  renalMode: 'normal',
  endoImmSub: 'endocrine',
  endocrineMode: 'normal',
  immuneMode: 'primary',
};

// Reusable Editorial Muscle O·I·I·A Pocket Card + Instant Active-Recall 1-Question Mini-Quiz!
function renderOiiaPocketCard(muscleKey) {
  const m = MUSCLE_OIIA_BANK[muscleKey];
  if (!m) return '';
  return `
    <div class="oiia-card" data-oiia="${muscleKey}">
      <div class="oiia-title">
        <span>${m.name}</span>
        <span class="qsc-cat" style="margin:0">${m.nerveBadge}</span>
      </div>
      <div class="oiia-grid">
        <div class="oiia-k">Origin</div><div class="oiia-v">${m.origin}</div>
        <div class="oiia-k">Insertion</div><div class="oiia-v">${m.insertion}</div>
        <div class="oiia-k">Nerve</div><div class="oiia-v"><strong>${m.innervation}</strong></div>
        <div class="oiia-k">Action</div><div class="oiia-v">${m.action}</div>
      </div>
      <div class="mini-quiz-box">
        <div class="mini-quiz-q">Quick Recall: ${m.quiz.q}</div>
        <div class="mini-quiz-opts">
          ${m.quiz.opts.map((opt, idx) => `<button class="mini-quiz-opt" data-mq-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`).join('')}
        </div>
        <div class="mini-quiz-fb" style="margin-top:5px;font-size:11px;color:var(--text-muted);display:none;"></div>
      </div>
    </div>
  `;
}

function bindOiiaQuiz(container) {
  container.querySelectorAll('.oiia-card').forEach((card) => {
    const m = MUSCLE_OIIA_BANK[card.dataset.oiia];
    const qBox = card.querySelector('.mini-quiz-box');
    const ans = m ? m.quiz.ans : (qBox && qBox.dataset.oiiaAns !== undefined ? parseInt(qBox.dataset.oiiaAns, 10) : null);
    const exp = m ? m.quiz.exp : (qBox?.dataset.oiiaExp || '');
    if (ans === null || Number.isNaN(ans)) return;
    const fb = card.querySelector('.mini-quiz-fb');
    card.querySelectorAll('.mini-quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = parseInt(btn.dataset.mqIdx ?? btn.dataset.mqidx, 10);
        card.querySelectorAll('.mini-quiz-opt').forEach((b, i) => {
          b.classList.remove('correct', 'wrong');
          if (i === ans) b.classList.add('correct');
          else if (i === chosen) b.classList.add('wrong');
        });
        if (fb) {
          fb.style.display = 'block';
          fb.innerHTML = `${chosen === ans ? '<strong>Correct!</strong> ' : '<strong>Review:</strong> '}${exp}`;
        }
      });
    });
  });
}

const surgicalVideo = new SurgicalVideoPlayer(document.getElementById('surgicalVideoCard'), () => {
  surgicalState.videoOpen = false;
  if (currentMode === 'surgical') {
    renderSurgicalCircumcisionGuide();
    renderBottomDock();
  }
});

// Helper: Render rich 2-line Textbook Hover Callout clamped inside screen bounds!
function showTextbookHoverTooltip({ title, category, shortFn }, x, y) {
  if (!hoverTooltip || !title) {
    if (hoverTooltip) hoverTooltip.style.display = 'none';
    return;
  }
  hoverTooltip.innerHTML = `
    <div class="ht-head">
      <span class="ht-cat">${category || 'Anatomy'}</span>
      <span class="ht-title">${title}</span>
    </div>
    <div class="ht-fn">${shortFn || ''}</div>
    <div class="ht-hint">Click for textbook note &amp; clinical pearl</div>
  `;
  hoverTooltip.style.display = 'block';
  const tw = hoverTooltip.offsetWidth || 280;
  const th = hoverTooltip.offsetHeight || 72;
  const px = Math.min(window.innerWidth - tw - 12, Math.max(12, x + 16));
  const py = Math.min(window.innerHeight - th - 12, Math.max(12, y - 14));
  hoverTooltip.style.left = `${px}px`;
  hoverTooltip.style.top = `${py}px`;
}

// Listen for hover events directly on 3D pin labels too!
window.addEventListener('anatolab-pin-hover', (ev) => {
  if (currentMode === 'quiz' || !ev.detail) {
    if (hoverTooltip) hoverTooltip.style.display = 'none';
    return;
  }
  showTextbookHoverTooltip(ev.detail, ev.detail.x, ev.detail.y);
});

// Helper: Show floating Quick-Study Textbook Card if right panel is collapsed/hidden so clicks ALWAYS teach!
function showQuickStudyCardIfCollapsed(title, fn, category = 'Anatomy') {
  if (!quickStudyCard) return;
  const panelHidden = rightPanel.classList.contains('collapsed') || rightPanel.classList.contains('hidden') || window.innerWidth <= 1024;
  if (!panelHidden) {
    quickStudyCard.classList.add('hidden');
    return;
  }
  quickStudyCard.innerHTML = `
    <div class="qsc-head">
      <div>
        <span class="qsc-cat">${category}</span>
        <div class="qsc-title">📍 ${title}</div>
      </div>
      <button class="chip-btn" id="closeQuickStudyBtn" title="Close">✕</button>
    </div>
    <div class="qsc-body">${fn}</div>
    <div class="qsc-actions">
      <span style="font-size:10.5px;color:var(--text-muted)">Interactive 3D Textbook Note</span>
      <button class="chip-btn active" id="openFullGuideBtn">📋 Full Guide →</button>
    </div>
  `;
  quickStudyCard.classList.remove('hidden');
  document.getElementById('closeQuickStudyBtn')?.addEventListener('click', () => quickStudyCard.classList.add('hidden'));
  document.getElementById('openFullGuideBtn')?.addEventListener('click', () => {
    quickStudyCard.classList.add('hidden');
    rightPanel.classList.remove('collapsed', 'mobile-closed');
    reopenRightBtn.classList.add('hidden');
    refreshCurrentRightPanel();
  });
}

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
    if (sliceViewActive && typeof radiologyViewer !== 'undefined') {
      radiologyViewer.render(sliceActiveAxis, engine.atlasMod.state.slicePos[sliceActiveAxis], engine.selectedOrganId);
    }
  },
  onSelect: (organId, submeshName) => {
    if (currentMode === 'atlas') {
      renderAtlasInspector(organId, submeshName);
      if (sliceViewActive && typeof radiologyViewer !== 'undefined') {
        radiologyViewer.render(sliceActiveAxis, engine.atlasMod.state.slicePos[sliceActiveAxis], organId);
      }
      if (organId) {
        const meta = NIH_ORGANS[organId];
        if (meta) {
          const info = lookupStructureInfo(submeshName || meta.name, meta.summary || meta.function);
          showQuickStudyCardIfCollapsed(info.title, meta.summary || meta.function || info.fullFn, meta.system || info.category);
        }
      }
    }
  },
  onPinInfo: (title, fn, category) => {
    const info = lookupStructureInfo(title, fn);
    activePinCard = { title: info.title, fn: fn && fn.length > 24 ? fn : info.fullFn, category: category || info.category };
    // Auto-sync tapped 3D muscle -> right panel O·I·I·A Pocket Card & Quick-Recall Quiz!
    if (currentMode === 'physio' && physioState.sub === 'muscle' && title) {
      const t = title.toLowerCase();
      const mapHit =
        t.includes('triceps') ? 'triceps_brachii' :
        t.includes('biceps fem') || t.includes('semitend') || t.includes('hamstring') ? 'hamstrings' :
        t.includes('biceps') || t.includes('brachialis') ? 'biceps_brachii' :
        t.includes('quadriceps') || t.includes('rectus fem') || t.includes('vastus') ? 'quadriceps' :
        t.includes('plantar') ? 'plantar_fascia' :
        t.includes('tibialis') ? 'tibialis_anterior' :
        t.includes('gastroc') || t.includes('soleus') || t.includes('achilles') ? 'gastroc_soleus' :
        t.includes('masseter') ? 'masseter' :
        t.includes('temporalis') ? 'temporalis' :
        t.includes('pterygoid') ? 'lateral_pterygoid' :
        t.includes('gluteus med') ? 'gluteus_medius' :
        t.includes('gluteus max') ? 'gluteus_maximus' :
        t.includes('psoas') || t.includes('iliacus') ? 'iliopsoas' :
        t.includes('diaphragm') ? 'diaphragm' : null;
      if (mapHit) physioState.muscleOiiaKey = mapHit;
    }
    refreshCurrentRightPanel();
    rightPanelBody.scrollTop = 0;
    showQuickStudyCardIfCollapsed(activePinCard.title, activePinCard.fn, activePinCard.category);
  },
  onHover: (hit, x, y) => {
    if (currentMode === 'quiz' || !hit) {
      hoverTooltip.style.display = 'none';
      return;
    }
    if (hit.anatomyLabel) {
      const info = lookupStructureInfo(hit.anatomyLabel, hit.anatomyFunction || null);
      showTextbookHoverTooltip(info, x, y);
      return;
    }
    if (hit.organId) {
      const meta = NIH_ORGANS[hit.organId];
      if (!meta) {
        hoverTooltip.style.display = 'none';
        return;
      }
      const displayLabel = hit.submeshName && hit.submeshName !== meta.name ? `${meta.name} — ${hit.submeshName}` : meta.name;
      const info = lookupStructureInfo(displayLabel, meta.summary || meta.function || null);
      showTextbookHoverTooltip({
        title: displayLabel,
        category: info.category || meta.system || 'Organ',
        shortFn: info.shortFn,
      }, x, y);
      return;
    }
    hoverTooltip.style.display = 'none';
  },
  onQuizClick: (organId) => handleOsceAnswer(organId),
  onTelemetry: (mode, data) => updateTelemetry(mode, data),
});

function pinFocusHtml() {
  if (!activePinCard) return '';
  return `
    <div class="pin-focus-card">
      ${activePinCard.category ? `<span class="qsc-cat" style="margin-bottom:5px">${activePinCard.category}</span>` : ''}
      <h4>📍 ${activePinCard.title}</h4>
      <p>${activePinCard.fn}</p>
    </div>
  `;
}

function moduleQuickNoteHtml(key) {
  const qn = MODULE_QUICK_NOTES[key];
  if (!qn) return '';
  return `
    <details class="quick-note" open>
      <summary><span>🧪 Critical Bio, Enzymes &amp; NHS / KKM Note</span><span>▾</span></summary>
      <div class="quick-note-body">
        <div><strong>⚙️ Role:</strong> ${qn.job}</div>
        <div><strong>🧬 Enzymes / Bio:</strong> ${qn.enzymes}</div>
        <div><strong>🏥 NHS / KKM Guideline:</strong> ${qn.nhs}</div>
      </div>
    </details>
    <div class="action-row" style="margin-bottom:9px;">
      <button class="btn" data-quiz-unit="${qn.unit}">🎯 Quiz This Topic (Study Path)</button>
    </div>
  `;
}

function insertModuleQuickNote(key) {
  const html = moduleQuickNoteHtml(key);
  if (!html) return;
  const sum = rightPanelBody.querySelector('.inspect-summary');
  if (sum) sum.insertAdjacentHTML('afterend', html);
  else rightPanelBody.insertAdjacentHTML('beforeend', html);
}

// Delegated handler for any contextual "🎯 Quiz This Topic" button inside rightPanelBody!
rightPanelBody.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-quiz-unit]');
  if (!btn) return;
  const u = STUDY_UNITS.find((x) => x.id === btn.dataset.quizUnit) || STUDY_UNITS[0];
  switchMode('quiz');
  startUnitQuiz(u);
});

function refreshCurrentRightPanel() {
  if (currentMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
  else if (currentMode === 'skeleton') renderBoneSkeletonGuide();
  else if (currentMode === 'nervous') renderNervousGuide();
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
  if (maleUrologyLoaded) postToMaleUrology({ type: 'anatolab-theme', dark: isDark });
});

// === 360° TURNTABLE SLIDER ===
const rotSlider = document.getElementById('rotate360Slider');
const rotVal = document.getElementById('rotate360Val');
rotSlider.addEventListener('input', () => {
  const deg = parseInt(rotSlider.value, 10);
  rotVal.textContent = `${deg}°`;
  engine.setTurntableAngle(deg);
});

// === SYSTEM 3-STATE TOGGLES (Solid · ◐ Ghost 20% · Off) ===
function renderSystemList() {
  systemList.innerHTML = '';
  NIH_SYSTEMS.forEach((sys) => {
    const mode = engine.atlasMod.state.systemMode[sys.id] || (engine.atlasMod.state.systemVisible[sys.id] ? 'solid' : 'hidden');
    const label = lang === 'bm' && BM_SYSTEMS[sys.id] ? BM_SYSTEMS[sys.id] : sys.name;
    const row = document.createElement('div');
    row.className = 'layer-row';
    row.innerHTML = `
      <div class="layer-top">
        <span class="layer-name-wrap">
          <span class="layer-dot" style="background:${sys.color}"></span>
          <span>${label}</span>
        </span>
        <div class="sys-tri" data-sys="${sys.id}">
          <button class="sys-tri-btn ${mode === 'solid' ? 'active' : ''}" data-smode="solid" title="Solid (100%)">On</button>
          <button class="sys-tri-btn ${mode === 'ghost' ? 'ghost-active' : ''}" data-smode="ghost" title="Ghost (20% Translucent)">◐</button>
          <button class="sys-tri-btn ${mode === 'hidden' ? 'active' : ''}" data-smode="hidden" title="Hide System">Off</button>
        </div>
      </div>
    `;
    systemList.appendChild(row);
  });

  systemList.querySelectorAll('.sys-tri').forEach((grp) => {
    grp.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-smode]');
      if (!btn) return;
      engine.atlasMod.setSystemMode(grp.dataset.sys, btn.dataset.smode);
      renderSystemList();
    });
  });
}

// === BILINGUAL EN / BM (BAHASA MELAYU ASASI PERUBATAN) TOGGLE ===
function applyLanguageUI() {
  const L = UI_LABELS[lang];
  langToggleBtn.textContent = lang === 'bm' ? '🌐 BM' : '🌐 EN';
  langToggleBtn.classList.toggle('active', lang === 'bm');
  modeTabs.querySelectorAll('[data-mode]').forEach((b) => {
    if (L[b.dataset.mode]) b.textContent = L[b.dataset.mode];
  });
  view3dBtn.textContent = L.view3d;
  viewSliceBtn.textContent = L.viewSlice;
  compareToggleBtn.textContent = L.compare;
  quizViewBtn.textContent = L.quizThis;
  leftPanelTitle.textContent = L.atlasControls;
  globalSearchInput.placeholder = L.searchPlaceholder;
  renderSystemList();
  refreshCurrentRightPanel();
  if (currentMode === 'quiz') renderStudyPathHub();
}

langToggleBtn.addEventListener('click', () => {
  lang = lang === 'en' ? 'bm' : 'en';
  applyLanguageUI();
});

// === COLLAPSIBLE DESKTOP PANELS (Give 95% Space to 3D Canvas!) ===
document.getElementById('collapseLeftBtn').addEventListener('click', () => {
  leftPanel.classList.add('collapsed');
  reopenLeftBtn.classList.remove('hidden');
});
reopenLeftBtn.addEventListener('click', () => {
  leftPanel.classList.remove('collapsed');
  reopenLeftBtn.classList.add('hidden');
});
document.getElementById('collapseRightBtn').addEventListener('click', () => {
  rightPanel.classList.add('collapsed');
  reopenRightBtn.classList.remove('hidden');
});
reopenRightBtn.addEventListener('click', () => {
  rightPanel.classList.remove('collapsed');
  reopenRightBtn.classList.add('hidden');
});

// === INSTANT GLOBAL SEARCH ('/' SHORTCUT!) ===
function getGlobalSearchItems() {
  const items = [];
  NIH_ORGAN_LIST.filter((o) => o.system !== 'integumentary').forEach((o) => {
    const bm = BM_ORGANS[o.id] ? ` · ${BM_ORGANS[o.id]}` : '';
    items.push({
      title: o.name,
      sub: `${o.latin}${bm} (${o.system})`,
      tag: '3D Atlas',
      go: () => {
        if (currentMode !== 'atlas') switchMode('atlas');
        if (compareState.active) exitCompareMode();
        if (o.sex === 'female' && engine.atlasMod.state.sex !== 'female') {
          engine.atlasMod.setSex('female');
          document.querySelectorAll('#sexSwitch .chip-btn').forEach((b) => b.classList.toggle('active', b.dataset.sex === 'female'));
        }
        engine.selectOrgan(o.id, null, true);
      },
    });
  });
  [
    ['full_skeleton', 'Full Human Skeleton (206 Bones)', 'Axial 80 + Appendicular 126'],
    ['skull_bones', 'Skull Bones (22 Bones)', 'Frontal, Parietal, Occipital, Temporal, Sphenoid, Mandible'],
    ['spine_pelvis', 'Spine (33 Vertebrae) & Pelvis', 'Cervical, Thoracic, Lumbar, Sacrum, Ilium, Ischium, Pubis'],
    ['ribcage_shoulder', 'Ribcage & Shoulder Girdle', 'Sternum, 12 Ribs, Costal Cartilage, Clavicle, Scapula'],
    ['hand_bones', 'Hand & Wrist Bones (27 Bones)', '8 Carpals (Scaphoid–Hamate), Metacarpals, Phalanges'],
    ['foot_bones', 'Foot & Ankle Bones (26 Bones)', 'Calcaneus, Talus, Navicular, Cuboid, 3 Cuneiforms, Lisfranc'],
    ['long_bone', 'Long Bone Cutaway (Femur)', 'Articular Cartilage, Red/Yellow Marrow, Epiphyseal Line, Periosteum'],
    ['osteon', 'Microscopic Osteon (Haversian)', 'Lamellae, Osteocytes, Canaliculi, Haversian & Volkmann Canals'],
  ].forEach(([sub, title, subText]) => {
    items.push({
      title,
      sub: subText,
      tag: 'Skeleton',
      go: () => {
        boneState.subMode = sub;
        switchMode('skeleton');
        const cam = engine.boneMod.getCameraForSubMode(sub, 'anterior');
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
      },
    });
  });
  [
    ['female_repro', 'Female Reproductive System (Uterus & Ovaries)', 'Endometrium, Cervix, Fallopian Tubes, Fimbriae'],
    ['embryology', 'Pregnancy & Fertilization (Day 0–9 Implantation → 40w Birth)', 'Ovary Ovulation, Fallopian Ampulla, Zygote, Morula, Blastocyst, Placenta & Birth'],
    ['spermatogenesis', 'Spermatogenesis & Meiosis (Testis · Tubule · 4 Sperm)', 'Seminiferous Tubules, Sertoli & Leydig Cells, Meiosis I & II, Acrosome & Flagellum'],
    ['male_repro', 'Male Reproductive System (Before / After)', 'Bladder, Prostate, Paired Testes, Epididymis, Vas Deferens'],
    ['eye_3d', 'Human Eye Cross-Section & Light Rays', 'Cornea, Iris, Ciliary Body, Lens, Choroid, Retina, Fovea, CN II'],
    ['ear_3d', 'Human Ear Cross-Section & Sound Waves', 'Pinna, Eardrum, Malleus/Incus/Stapes, Semicircular Canals, Cochlea'],
    ['nose_mouth_3d', 'Nose, Sinuses, Mouth & Throat (ENT)', 'Turbinates, Palate, Tongue, Epiglottis, Trachea vs Esophagus'],
    ['skin_histology', 'Skin Histology & Sweating / Goosebumps', 'Epidermis, Dermis, Coiled Eccrine & Apocrine Sweat Glands'],
    ['nail_3d', 'Fingernail & Toenail Anatomy (Hand & 5 Toes)', 'Nail Plate, Lunula, Matrix, Nail Bed, Cuticle, Digital Vessels & Distal Phalanx'],
    ['hair_3d', 'Human Hair Follicle & Keratin Structure', 'Hair Papilla, Sebaceous Gland, Arrector Pili, Cuticle Scales, Cortex & α-Helix'],
    ['hand_wrist', 'Carpal Tunnel Release (Palmar Hand)', 'Median Nerve, Transverse Carpal Ligament, Thenar Muscles'],
    ['leg_knee', 'Surgical Leg, Knee & Dorsalis Pedis', 'ACL/MCL, Common Fibular Nerve, Achilles Tendon'],
  ].forEach(([sub, title, subText]) => {
    items.push({
      title,
      sub: subText,
      tag: 'Organs & ENT',
      go: () => {
        skinHandState.subMode = sub;
        switchMode('skin_hand');
        if (sub === 'embryology') {
          engine.setSkinHandView('embryology');
          engine.embryoMod.setParams({ week: skinHandState.embryoWeek, playing: skinHandState.embryoPlaying });
        } else if (sub === 'spermatogenesis') {
          engine.setSkinHandView('spermatogenesis');
          engine.spermMod.setParams({ focus: skinHandState.spermFocus, playing: skinHandState.spermPlaying });
        } else if (sub === 'nail_3d' || sub === 'hair_3d') {
          engine.setSkinHandView('nail_hair');
          engine.nailHairMod.setParams({ subMode: sub, nailDigit: skinHandState.nailDigit, nailExploded: skinHandState.nailExploded, hairDamaged: skinHandState.hairDamaged, hairGoosebumps: skinHandState.hairGoosebumps });
        } else {
          engine.setSkinHandView('default');
          const cam = engine.skinHandMod.getCameraForSubMode(sub);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        }
        renderSkinHandGuide();
        renderBottomDock();
      },
    });
  });
  [
    ['forceps_guided', 'Circumcision · 01 Forceps-Guided (WHO)', 'Traction forceps, Kocher clamp, distal scalpel'],
    ['sleeve_resection', 'Circumcision · 02 Sleeve Resection', 'Dual circumferential incision, Buck\'s fascia'],
    ['dorsal_slit', 'Circumcision · 03 Dorsal Slit (Phimosis)', '10 & 2 o\'clock hemostats, 12 o\'clock scissors'],
    ['plastibell', 'Circumcision · 04 Plastibell Open-Ring', 'Sutureless ring clamp, silk tie, break-off handle'],
    ['stapler_zsr', 'Circumcision · 05 ZSR Circular Stapler', 'Inner bell shield, host shell, titanium micro-staples'],
  ].forEach(([m, title, subText]) => {
    items.push({
      title,
      sub: subText,
      tag: 'Male Urology',
      go: () => {
        surgicalState.method = m;
        surgicalState.stage = 2;
        switchMode('surgical');
      },
    });
  });
  [
    ['brain_3d', 'Allen 3D Human Brain (141 Regions + Deep Limbic)', 'Frontal, Parietal, Temporal, Occipital, Cerebellum, Brainstem, Thalamus, Hippocampus'],
    ['cns_pns', 'Full-Body Nervous System (CNS & PNS Plexuses)', 'Brain, Spinal Cord, Vagus CN X, Brachial Plexus, Sciatic & Femoral Nerves'],
    ['neuron_synapse', 'Myelinated Motor Neuron & Synaptic Cleft', 'Saltatory Conduction, Nodes of Ranvier, Multiple Sclerosis Demyelination, ACh'],
  ].forEach(([sub, title, subText]) => {
    items.push({
      title,
      sub: subText,
      tag: 'Nervous',
      go: () => {
        nervousState.subMode = sub;
        switchMode('nervous');
        const cam = engine.nervousMod.getCameraForSubMode(sub);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
      },
    });
  });
  [
    ['gi_tract', 'Eating & 5-Stage Digestive Process (Real CT GI)', 'Mouth/Esophagus Peristalsis, Stomach HCl/Pepsin, Bile/Pancreas, Portal Vein & Colon'],
    ['villus_micro', 'Microscopic Gut Villus & Celiac Disease', 'Brush-Border Microvilli, Enterocytes, Glucose Blood Capillary vs. Fat Lacteal'],
    ['liver_bile', 'Liver Function, Hepatic Lobule & Green Bile', 'Counter-Current Portal Triad, Central Vein, CYP450 Detox & Gallbladder CCK Squeeze'],
    ['renal_urinary', 'Kidney Filtration, 3D Nephron & Bladder Function', 'Real CT Kidneys & Bladder, Loop of Henle, High-ADH Aquaporin-2 & Micturition'],
  ].forEach(([sub, title, subText]) => {
    items.push({
      title,
      sub: subText,
      tag: 'Physio & GI',
      go: () => {
        physioState.sub = 'digestive';
        physioState.digestSub = sub;
        switchMode('physio');
        engine.setPhysioSub('digestive');
        engine.digestMod.setParams({
          subMode: sub,
          playing: physioState.digestPlaying,
          celiacAtrophy: physioState.celiacAtrophy,
          cckMeal: physioState.cckMeal,
          renalMode: physioState.renalMode,
        });
        const cam = engine.digestMod.getCameraForSubMode(sub);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        renderPhysioGuide();
        renderBottomDock();
      },
    });
  });
  items.push(
    { title: 'Endocrine System & Hormone Feedback (Diabetes · Thyroid)', sub: 'Hypothalamus, Pituitary, Thyroid T3/T4, Adrenals, Pancreatic Islet & GLUT4', tag: 'Physio & GI', go: () => { physioState.sub = 'endo_immune'; physioState.endoImmSub = 'endocrine'; switchMode('physio'); engine.setPhysioSub('endo_immune'); engine.endoImmMod.setParams({ subMode: 'endocrine', endocrineMode: physioState.endocrineMode }); renderPhysioGuide(); renderBottomDock(); } },
    { title: 'Immune & Lymphatic System (Macrophage · IgG Antibodies)', sub: 'Lymph Nodes, Thymus, Spleen, Bone Marrow, CD4+ T-Cell, B-Cell & Vaccine Memory', tag: 'Physio & GI', go: () => { physioState.sub = 'endo_immune'; physioState.endoImmSub = 'immune'; switchMode('physio'); engine.setPhysioSub('endo_immune'); engine.endoImmMod.setParams({ subMode: 'immune', immuneMode: physioState.immuneMode }); renderPhysioGuide(); renderBottomDock(); } },
    { title: 'Heart Electrical Conduction, 4 Valves & Live ECG (P-QRS-T)', sub: 'SA Node, AV Node, Bundle of His, Purkinje, Mitral/Aortic S1/S2, AFib & AV Block', tag: 'Blood', go: () => { bloodState.viewMode = 'ecg_valves'; switchMode('blood'); engine.bloodMod.setParams({ viewMode: 'ecg_valves', rhythm: bloodState.rhythm }); engine.setCameraPreset('ecg'); renderBloodGuide(); renderBottomDock(); } },
    { title: 'Bedside Cardiac POCUS Echo & 17-Segment AHA Bull’s-Eye (PLAX · PSAX · A4C · Subcostal)', sub: 'Real Clinical Echocardiogram Loops, Ultrasound Sector Plane, LVEF, WMSI, LAD/RCA/LCx STEMI & Tamponade', tag: 'Blood', go: () => { bloodState.viewMode = 'pocus_echo'; switchMode('blood'); engine.bloodMod.setParams({ viewMode: 'pocus_echo', pocusView: bloodState.pocusView, pocusTerritory: bloodState.pocusTerritory }); const cam = engine.bloodMod.getPocusCamera(bloodState.pocusView); if (cam) engine.flyTo(cam.pos, cam.target, 0.45); renderBloodGuide(); renderBottomDock(); } },
    { title: 'Full-Body Blood Circulation & Heart', sub: 'BPM, Cardiac Output, Carotid/Brachial/Radial/Femoral pulses', tag: 'Blood', go: () => { bloodState.viewMode = 'circulation'; switchMode('blood'); engine.bloodMod.setParams({ viewMode: 'circulation' }); engine.setCameraPreset('front'); renderBloodGuide(); renderBottomDock(); } },
    { title: 'Arm & Elbow Biomechanics (Biceps · Triceps)', sub: 'Real Z-Anatomy Humerus, Radius, Ulna, 27-Bone Hand · Class 3 Lever', tag: 'Muscle/Chem', go: () => { physioState.sub = 'muscle'; physioState.region = 'arm'; switchMode('physio'); engine.setPhysioSub('muscle'); engine.muscleMod.setParams({ region: 'arm', autoAnimate: true }); engine.flyTo(engine.muscleMod.getCameraForRegion('arm').pos, engine.muscleMod.getCameraForRegion('arm').target, 0.45); renderBottomDock(); } },
    { title: 'Leg & Knee Biomechanics (Quads · Hamstrings)', sub: 'Real Z-Anatomy Femur, Patella, Tibia, Fibula & 26-Bone Foot', tag: 'Muscle/Chem', go: () => { physioState.sub = 'muscle'; physioState.region = 'knee'; switchMode('physio'); engine.setPhysioSub('muscle'); engine.muscleMod.setParams({ region: 'knee', autoAnimate: true }); engine.flyTo(engine.muscleMod.getCameraForRegion('knee').pos, engine.muscleMod.getCameraForRegion('knee').target, 0.45); renderBottomDock(); } },
    { title: 'Ankle & Foot Biomechanics (Achilles · Class 2 Lever)', sub: 'Real Z-Anatomy Tibia, Fibula, 26-Bone Foot, Gastrocnemius & Soleus', tag: 'Muscle/Chem', go: () => { physioState.sub = 'muscle'; physioState.region = 'ankle'; switchMode('physio'); engine.setPhysioSub('muscle'); engine.muscleMod.setParams({ region: 'ankle', autoAnimate: true }); engine.flyTo(engine.muscleMod.getCameraForRegion('ankle').pos, engine.muscleMod.getCameraForRegion('ankle').target, 0.45); renderBottomDock(); } },
    { title: 'Jaw & TMJ Mastication (Masseter · Temporalis · Pterygoid)', sub: 'Real Z-Anatomy Skull & Mandible, TMJ Articular Disc, CN V3', tag: 'Muscle/Chem', go: () => { physioState.sub = 'muscle'; physioState.region = 'jaw'; switchMode('physio'); engine.setPhysioSub('muscle'); engine.muscleMod.setParams({ region: 'jaw', autoAnimate: true }); engine.flyTo(engine.muscleMod.getCameraForRegion('jaw').pos, engine.muscleMod.getCameraForRegion('jaw').target, 0.45); renderBottomDock(); } },
    { title: 'Hip Flexion & Trendelenburg (Iliopsoas · Gluteus Medius)', sub: 'Real Z-Anatomy Pelvis & Femur, Superior Gluteal Nerve & Psoas Sign', tag: 'Muscle/Chem', go: () => { physioState.sub = 'muscle'; physioState.region = 'hip'; switchMode('physio'); engine.setPhysioSub('muscle'); engine.muscleMod.setParams({ region: 'hip', autoAnimate: true }); engine.flyTo(engine.muscleMod.getCameraForRegion('hip').pos, engine.muscleMod.getCameraForRegion('hip').target, 0.45); renderBottomDock(); } },
    { title: 'Full-Body X-Ray, Whole-Body MRI & 3D CT VRT Angiography', sub: 'Head-to-Toe Lodox Radiograph, T1/T2/STIR Coronal MRI, Full-Page Zoom PACS', tag: 'Radiology', go: () => { switchMode('atlas'); setXrayStudioMode(true); } },
    { title: 'Male Urology: Full 3D Pelvis & NIH CT Dissection', sub: 'Prostate, Bladder, Seminal Vesicles, Urethra, Pudendal Nerve & Dissection Class', tag: 'Male Urology', go: () => openMaleUrology('pelvis') },
    { title: 'Male Urology: Intact vs. Circumcised 3D Comparison', sub: 'Foreskin/Prepuce, Frenulum, Coronal Sulcus, Histology & Circumcision Styles', tag: 'Male Urology', go: () => openMaleUrology('compare') },
    { title: 'Male Urology: 7-Layer Scrotum & Spermatic Cord', sub: 'Dartos, External/Internal Spermatic, Cremaster, Tunica Vaginalis, Hydrocele & Varicocele', tag: 'Male Urology', go: () => openMaleUrology('layers') },
    { title: 'Male Urology: Phimosis & Paraphimosis (NHS Grades 1–5)', sub: 'Kikiros Retractability Grades, BXO/Lichen Sclerosus & Paraphimosis Emergency', tag: 'Male Urology', go: () => openMaleUrology('phimosis') },
    { title: 'Male Urology: WHO / NHS Circumcision Surgical Methods', sub: 'Dorsal Slit, Sleeve Resection, Forceps-Guided, Plastibell, ShangRing & ZSR Stapler', tag: 'Male Urology', go: () => openMaleUrology('methods') },
    { title: 'Male Urology: Penile Hemodynamics & Erection Physiology', sub: 'Corpora Cavernosa, Helicines, NO/cGMP, Veno-Occlusive Mechanism & Priapism', tag: 'Male Urology', go: () => openMaleUrology('hemodynamics') },
    { title: 'Male Urology: Tanner Scale (Pubertal Stages G1–G5)', sub: 'Pediatric & Adolescent Endocrine Staging, Orchidometer Volume & Puberty Milestones', tag: 'Male Urology', go: () => openMaleUrology('tanner') },
    { title: 'Male Urology: 3D Practical & SBA OSCE Quiz', sub: 'Interactive Urology Clinical SBA & 3D Spotter Stations (NHS / BAUS / WHO)', tag: 'Male Urology', go: () => openMaleUrology('quiz') },
    { title: 'Chest & Breathing (Real CT Lungs & Diaphragm)', sub: 'Real Z-Anatomy Ribcage, NIH CT Lungs/Trachea, Boyle\'s Law & Phrenic C3–C5', tag: 'Muscle/Chem', go: () => { physioState.sub = 'muscle'; physioState.region = 'breathing'; switchMode('physio'); engine.setPhysioSub('muscle'); engine.muscleMod.setParams({ region: 'breathing', autoAnimate: true }); engine.flyTo(engine.muscleMod.getCameraForRegion('breathing').pos, engine.muscleMod.getCameraForRegion('breathing').target, 0.45); renderBottomDock(); } },
    { title: 'Alveolar Gas Exchange (O₂ / CO₂)', sub: 'Hemoglobin binding Hb(O₂)₄ & Bicarbonate buffer', tag: 'Chemistry', go: () => { physioState.sub = 'chemical'; physioState.chemSub = 'gas_exchange'; switchMode('physio'); engine.setPhysioSub('chemical'); engine.chemMod.setParams({ subMode: 'gas_exchange' }); renderPhysioGuide(); renderBottomDock(); } },
    { title: 'Muscle Contraction Chemistry (Ca²⁺ + ATP)', sub: 'Neuromuscular junction, Troponin, Actin-Myosin power stroke', tag: 'Chemistry', go: () => { physioState.sub = 'chemical'; physioState.chemSub = 'muscle_atp'; switchMode('physio'); engine.setPhysioSub('chemical'); engine.chemMod.setParams({ subMode: 'muscle_atp' }); renderPhysioGuide(); renderBottomDock(); } }
  );
  return items;
}

let activeSearchItems = [];
function openSearchModal() {
  searchModal.classList.remove('hidden');
  globalSearchInput.value = '';
  renderSearchResults('');
  setTimeout(() => globalSearchInput.focus(), 30);
}
function closeSearchModal() {
  searchModal.classList.add('hidden');
}
function renderSearchResults(q) {
  const term = q.trim().toLowerCase();
  const all = getGlobalSearchItems();
  activeSearchItems = term
    ? all.filter((it) => `${it.title} ${it.sub} ${it.tag}`.toLowerCase().includes(term)).slice(0, 14)
    : all.slice(0, 12);
  searchResultsEl.innerHTML = activeSearchItems.length
    ? activeSearchItems
        .map(
          (it, idx) => `
        <div class="search-item" data-sidx="${idx}">
          <div>
            <div class="search-item-title">${it.title}</div>
            <div class="search-item-sub">${it.sub}</div>
          </div>
          <span class="search-item-tag">${it.tag}</span>
        </div>`
        )
        .join('')
    : `<div style="padding:16px;text-align:center;font-size:12.5px;color:var(--text-muted);">No matching organ, bone, or lab found.</div>`;
  searchResultsEl.querySelectorAll('[data-sidx]').forEach((el) => {
    el.addEventListener('click', () => {
      const chosen = activeSearchItems[parseInt(el.dataset.sidx, 10)];
      closeSearchModal();
      if (chosen) chosen.go();
    });
  });
}

document.getElementById('openSearchBtn').addEventListener('click', openSearchModal);
document.getElementById('closeSearchBtn').addEventListener('click', closeSearchModal);
searchModal.addEventListener('click', (e) => {
  if (e.target === searchModal) closeSearchModal();
});
globalSearchInput.addEventListener('input', () => renderSearchResults(globalSearchInput.value));
globalSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && activeSearchItems.length > 0) {
    closeSearchModal();
    activeSearchItems[0].go();
  }
});

// Keyboard shortcuts: '/' opens Search, 'Escape' closes Search, 'ArrowUp/Down' steps Pro Slice View!
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (e.key === 'Escape' && !searchModal.classList.contains('hidden')) {
    closeSearchModal();
    return;
  }
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === '/') {
    e.preventDefault();
    openSearchModal();
    return;
  }
  if (currentMode === 'atlas' && sliceViewActive && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    const delta = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.015 : -0.015;
    stepActiveSlice(delta);
  }
});

// === SYNCHRONIZED FULL-BODY 3D SLICE ↔ 2D CT & T2-MRI VIEWER + ORGAN DEEP-DIVE LAUNCHER ===
function launchOrganDeepDive(organId, dd) {
  if (!dd) return;
  if (sliceViewActive) setSliceViewMode(false);
  if (dd.mode === 'blood') {
    bloodState.viewMode = dd.viewMode || 'ecg_valves';
    switchMode('blood');
    engine.bloodMod.setParams({ viewMode: bloodState.viewMode, rhythm: bloodState.rhythm });
    if (bloodState.viewMode === 'ecg_valves') engine.setCameraPreset('ecg');
    renderBloodGuide();
    renderBottomDock();
  } else if (dd.mode === 'physio') {
    physioState.sub = dd.sub || 'digestive';
    if (dd.digestSub) physioState.digestSub = dd.digestSub;
    if (dd.chemSub) physioState.chemSub = dd.chemSub;
    if (dd.eiSub) physioState.eiSub = dd.eiSub;
    switchMode('physio');
    engine.setPhysioSub(physioState.sub);
    if (physioState.sub === 'digestive') engine.digestMod.setParams({ subMode: physioState.digestSub });
    if (physioState.sub === 'chemical') engine.chemMod.setParams({ subMode: physioState.chemSub });
    if (physioState.sub === 'endo_immune') engine.endoImmMod.setParams({ subMode: physioState.eiSub });
    renderPhysioGuide();
    renderBottomDock();
  } else if (dd.mode === 'skin_hand') {
    skinHandState.subMode = dd.sub || 'eye';
    switchMode('skin_hand');
    if (skinHandState.subMode === 'embryology') {
      engine.setSkinHandView('embryology');
    } else if (skinHandState.subMode === 'spermatogenesis') {
      engine.setSkinHandView('spermatogenesis');
    } else if (skinHandState.subMode === 'nail_3d' || skinHandState.subMode === 'hair_3d') {
      engine.setSkinHandView('nail_hair');
      engine.nailHairMod.setParams({ subMode: skinHandState.subMode });
    } else {
      engine.setSkinHandView('default');
      engine.skinHandMod.setParams({ subMode: skinHandState.subMode });
    }
    renderSkinHandGuide();
    renderBottomDock();
  } else {
    switchMode(dd.mode);
  }
}

const syncRadiologyBackdrop = () => {
  const dark = Boolean(engine.atlasMod.state.xray || engine.atlasMod.state.cinematicVrt);
  document.body.classList.toggle('radiology-dark-bg', currentMode === 'atlas' && dark);
};

const ensureLiveSliceActive = (ax = sliceActiveAxis || 'axial', posOverride = null) => {
  sliceActiveAxis = ax;
  if (xrayStudioActive) {
    xrayStudioActive = false;
    if (viewXrayBtn) viewXrayBtn.classList.remove('active');
    engine.atlasMod.setXray(false);
    xrayBtn.classList.remove('active');
  }
  sliceViewActive = true;
  view3dBtn.classList.remove('active');
  viewSliceBtn.classList.add('active');
  const pos = posOverride !== null ? posOverride : (engine.atlasMod.state.slicePos[ax] ?? 0);
  ['axial', 'sagittal', 'coronal'].forEach((k) => {
    engine.atlasMod.setSlice(k, k === ax, k === ax ? pos : engine.atlasMod.state.slicePos[k]);
  });
  bottomDock.classList.add('atlas-slice-dock');
  syncSliceCheckboxes();
  syncRadiologyBackdrop();
  renderBottomDock();
  radiologyViewer.render(ax, pos, engine.selectedOrganId);
};

const radiologyViewer = new RadiologySliceViewer(radiologyTray, engine.atlasMod, {
  onJumpAxial: (y) => {
    ensureLiveSliceActive('axial', y);
  },
  onChangeAxis: (ax) => {
    const defPos = ax === 'axial' ? (engine.atlasMod.state.slicePos.axial ?? 0.475) : 0.0;
    ensureLiveSliceActive(ax, defPos);
  },
  onSetSlicePos: (ax, val) => {
    ensureLiveSliceActive(ax, val);
  },
  onStepSlice: (delta) => {
    const ax = sliceActiveAxis || 'axial';
    const bounds = { axial: [-0.85, 0.92], sagittal: [-0.3, 0.3], coronal: [-0.22, 0.22] };
    const [mn, mx] = bounds[ax];
    const next = Math.max(mn, Math.min(mx, +(engine.atlasMod.state.slicePos[ax] + delta).toFixed(3)));
    ensureLiveSliceActive(ax, next);
  },
  onModalityChange: (mode) => {
    if (mode === 'xray') {
      sliceViewActive = false;
      xrayStudioActive = true;
      view3dBtn.classList.remove('active');
      viewSliceBtn.classList.remove('active');
      if (viewXrayBtn) viewXrayBtn.classList.add('active');
      ['axial', 'sagittal', 'coronal'].forEach((ax) => engine.atlasMod.setSlice(ax, false, engine.atlasMod.state.slicePos[ax]));
      engine.atlasMod.setXray(true);
      xrayBtn.classList.add('active');
      bottomDock.classList.add('hidden');
      syncSliceCheckboxes();
      syncRadiologyBackdrop();
    } else if (mode === 'real_ct') {
      bottomDock.classList.add('hidden');
      syncRadiologyBackdrop();
    } else {
      ensureLiveSliceActive(sliceActiveAxis || 'axial');
    }
  },
  onToggleVrt: () => {
    const next = !engine.atlasMod.state.cinematicVrt;
    if (next && xrayStudioActive) {
      xrayStudioActive = false;
      if (viewXrayBtn) viewXrayBtn.classList.remove('active');
    }
    engine.atlasMod.setCinematicVrt(next);
    xrayBtn.classList.toggle('active', engine.atlasMod.state.xray);
    syncRadiologyBackdrop();
    return next;
  },
  onToggleSpin: () => {
    const sb = document.getElementById('spinToggleBtn');
    if (sb) sb.click();
    return sb ? sb.classList.contains('active') : false;
  },
  onClose: () => {
    if (reopenPacsBtn && (sliceViewActive || xrayStudioActive)) {
      reopenPacsBtn.classList.remove('hidden');
    }
  },
  onHoverOrgan: (organId, x, y) => {
    if (!organId || !NIH_ORGANS[organId]) {
      hoverTooltip.style.display = 'none';
      return;
    }
    const meta = NIH_ORGANS[organId];
    const prof = RADIOLOGY_PROFILES[organId];
    const info = lookupStructureInfo(meta.name, meta.summary);
    showTextbookHoverTooltip({
      title: `${meta.name} (${prof?.hu || '+45 HU'})`,
      category: 'CT / MRI Slice',
      shortFn: `${info.shortFn} · MRI: ${prof?.mri || 'Soft tissue'}`,
    }, x, y);
  },
  onSelectOrgan: (organId) => {
    engine.selectOrgan(organId, null, true);
  },
  onDeepDive: (organId, dd) => launchOrganDeepDive(organId, dd),
});

if (reopenPacsBtn) {
  reopenPacsBtn.addEventListener('click', () => {
    reopenPacsBtn.classList.add('hidden');
    radiologyViewer.setVisible(true);
  });
}

// === FLOATING PRO ATLAS BAR: 3D VIEW | SLICE VIEW | X-RAY | 3D COMPARE | QUIZ THIS VIEW ===
let xrayStudioActive = false;

function setXrayStudioMode(enabled) {
  xrayStudioActive = enabled;
  if (viewXrayBtn) viewXrayBtn.classList.toggle('active', enabled);
  if (reopenPacsBtn) reopenPacsBtn.classList.add('hidden');
  if (enabled) {
    if (compareState.active) exitCompareMode();
    sliceViewActive = false;
    view3dBtn.classList.remove('active');
    viewSliceBtn.classList.remove('active');
    ['axial', 'sagittal', 'coronal'].forEach((ax) => engine.atlasMod.setSlice(ax, false, engine.atlasMod.state.slicePos[ax]));
    engine.atlasMod.setCtContrast(false);
    engine.atlasMod.setXray(true);
    xrayBtn.classList.add('active');
    syncSliceCheckboxes();
    syncRadiologyBackdrop();
    engine.flyTo([0.08, 0.12, 2.95], [0.0, 0.02, -0.02], 0.45);
    bottomDock.classList.add('hidden');
    radiologyViewer.setVisible(true);
    radiologyViewer.setModality('xray', false);
  } else {
    engine.atlasMod.setXray(false);
    engine.atlasMod.setCinematicVrt(false);
    xrayBtn.classList.remove('active');
    syncRadiologyBackdrop();
    if (!sliceViewActive) {
      view3dBtn.classList.add('active');
      radiologyViewer.setVisible(false);
      engine.flyTo([0.12, 0.28, 2.75], [-0.02, 0.04, -0.02], 0.45);
    }
  }
}

function setSliceViewMode(enabled) {
  sliceViewActive = enabled;
  if (reopenPacsBtn) reopenPacsBtn.classList.add('hidden');
  if (enabled && xrayStudioActive) {
    xrayStudioActive = false;
    if (viewXrayBtn) viewXrayBtn.classList.remove('active');
    engine.atlasMod.setXray(false);
    xrayBtn.classList.remove('active');
  }
  view3dBtn.classList.toggle('active', !enabled && !xrayStudioActive);
  viewSliceBtn.classList.toggle('active', enabled);
  if (enabled) {
    if (compareState.active) exitCompareMode();
    if (sliceActiveAxis === 'axial' && Math.abs(engine.atlasMod.state.slicePos.axial - 0.42) < 0.03) {
      engine.atlasMod.state.slicePos.axial = 0.475;
    }
    engine.atlasMod.setSlice('axial', sliceActiveAxis === 'axial', engine.atlasMod.state.slicePos.axial);
    engine.atlasMod.setSlice('sagittal', sliceActiveAxis === 'sagittal', engine.atlasMod.state.slicePos.sagittal);
    engine.atlasMod.setSlice('coronal', sliceActiveAxis === 'coronal', engine.atlasMod.state.slicePos.coronal);
    syncSliceCheckboxes();
    syncRadiologyBackdrop();
    engine.flyTo([0.14, 0.50, 2.15], [-0.02, -0.08, -0.02], 0.5);
    bottomDock.classList.add('atlas-slice-dock');
    radiologyViewer.setVisible(true);
    if (radiologyViewer.viewModality === 'xray') radiologyViewer.setModality('split', false);
    else radiologyViewer.render(sliceActiveAxis, engine.atlasMod.state.slicePos[sliceActiveAxis], engine.selectedOrganId);
  } else {
    ['axial', 'sagittal', 'coronal'].forEach((ax) => engine.atlasMod.setSlice(ax, false, engine.atlasMod.state.slicePos[ax]));
    engine.atlasMod.setCtContrast(false);
    engine.atlasMod.setCinematicVrt(false);
    syncSliceCheckboxes();
    syncRadiologyBackdrop();
    bottomDock.classList.remove('atlas-slice-dock');
    radiologyViewer.setVisible(false);
    if (!xrayStudioActive) engine.flyTo([0.12, 0.28, 2.75], [-0.02, 0.04, -0.02], 0.45);
  }
  renderBottomDock();
}

function syncSliceCheckboxes() {
  const s = engine.atlasMod.state.sliceEnabled;
  const p = engine.atlasMod.state.slicePos;
  document.getElementById('sliceAxialToggle').checked = s.axial;
  document.getElementById('sliceSagToggle').checked = s.sagittal;
  document.getElementById('sliceCorToggle').checked = s.coronal;
  document.getElementById('sliceAxialRange').value = p.axial;
  document.getElementById('sliceSagRange').value = p.sagittal;
  document.getElementById('sliceCorRange').value = p.coronal;
}

function stepActiveSlice(delta) {
  const bounds = { axial: [-0.85, 0.92], sagittal: [-0.3, 0.3], coronal: [-0.22, 0.22] };
  const [min, max] = bounds[sliceActiveAxis];
  const next = Math.max(min, Math.min(max, +(engine.atlasMod.state.slicePos[sliceActiveAxis] + delta).toFixed(3)));
  engine.atlasMod.setSlice(sliceActiveAxis, true, next);
  syncSliceCheckboxes();
  renderBottomDock();
  if (sliceViewActive) radiologyViewer.render(sliceActiveAxis, next, engine.selectedOrganId);
}

view3dBtn.addEventListener('click', () => {
  if (xrayStudioActive) setXrayStudioMode(false);
  if (sliceViewActive) setSliceViewMode(false);
  if (compareState.active) exitCompareMode();
});
viewSliceBtn.addEventListener('click', () => setSliceViewMode(!sliceViewActive));
if (viewXrayBtn) viewXrayBtn.addEventListener('click', () => setXrayStudioMode(!xrayStudioActive));

async function enterCompareMode() {
  if (xrayStudioActive) setXrayStudioMode(false);
  if (sliceViewActive) setSliceViewMode(false);
  view3dBtn.classList.remove('active');
  compareState.active = true;
  compareToggleBtn.classList.add('active');
  rightPanel.classList.remove('collapsed');
  reopenRightBtn.classList.add('hidden');
  await engine.atlasMod.setCompare(compareState.organA, compareState.organB);
  renderComparePanel();
}

function exitCompareMode() {
  compareState.active = false;
  compareToggleBtn.classList.remove('active');
  if (!sliceViewActive && !xrayStudioActive) view3dBtn.classList.add('active');
  engine.atlasMod.setCompare(null, null);
  if (currentMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
}

compareToggleBtn.addEventListener('click', () => {
  if (compareState.active) exitCompareMode();
  else enterCompareMode();
});

quizViewBtn.addEventListener('click', () => {
  switchMode('quiz');
  startUnitQuiz(STUDY_UNITS[0]);
});

// Onboarding Card (First-Visit only)
try {
  if (localStorage.getItem('anatolab_onboard_v4') !== 'done') {
    onboardCard.classList.remove('hidden');
  }
} catch {}
document.getElementById('dismissOnboardBtn').addEventListener('click', () => {
  onboardCard.classList.add('hidden');
  try {
    localStorage.setItem('anatolab_onboard_v4', 'done');
  } catch {}
});

// === MALE / FEMALE SWITCH ===
document.getElementById('sexSwitch').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-sex]');
  if (!btn) return;
  document.querySelectorAll('#sexSwitch .chip-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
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
  syncRadiologyBackdrop();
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
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
  compareState.active = false;
  compareToggleBtn.classList.remove('active');
  sliceViewActive = false;
  xrayStudioActive = false;
  view3dBtn.classList.add('active');
  viewSliceBtn.classList.remove('active');
  if (viewXrayBtn) viewXrayBtn.classList.remove('active');
  if (reopenPacsBtn) reopenPacsBtn.classList.add('hidden');
  radiologyViewer.setVisible(false);
  engine.atlasMod.resetAll();
  syncRadiologyBackdrop();
  explodeSlider.value = 0;
  explodeVal.textContent = '0%';
  rotSlider.value = 0;
  rotVal.textContent = '0°';
  xrayBtn.classList.remove('active');
  syncSliceCheckboxes();
  renderSystemList();
  engine.selectOrgan(null);
  engine.setCameraPreset('front');
  renderBottomDock();
});

// =========================================================================
// 3D SPATIAL COMPARE PANEL (GOLD vs CYAN + EXACT CM AXES — EASYANAT STYLE!)
// =========================================================================
function renderComparePanel() {
  rightPanelTitle.textContent = lang === 'bm' ? '⚖️ Perbandingan Ruang 3D' : '⚖️ 3D Spatial Compare';
  const sex = engine.atlasMod.state.sex;
  const orgs = NIH_ORGAN_LIST.filter((o) => o.system !== 'integumentary' && (o.sex === 'both' || o.sex === sex));
  const m = engine.atlasMod.getCompareMetrics();

  const makeAxisCard = (title, label, valCm, negName, posName) => {
    const pct = Math.min(48, Math.abs(valCm) * 1.4);
    const leftPct = valCm >= 0 ? 50 : 50 - pct;
    return `
      <div class="axis-card">
        <div class="axis-head">
          <span>${title}</span>
          <span style="color:var(--accent);">${label}</span>
        </div>
        <div class="axis-bar-track">
          <div class="axis-bar-fill" style="left:${leftPct}%;width:${Math.max(4, pct)}%;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-top:3px;">
          <span>${negName}</span><span>${posName}</span>
        </div>
      </div>
    `;
  };

  rightPanelBody.innerHTML = `
    <span class="badge">GOLD 🟡 VS. CYAN 🔵 · LIVE CM ANATOMY AXES</span>
    <p class="inspect-summary">Compare any two real NIH 3D organs over a ghosted body to master <strong>anterior/posterior, superior/inferior &amp; medial/lateral</strong> exam relationships!</p>

    <div class="compare-select-row">
      <select id="cmpSelA" class="compare-select gold">
        ${orgs.map((o) => `<option value="${o.id}" ${o.id === compareState.organA ? 'selected' : ''}>🟡 ${o.name}</option>`).join('')}
      </select>
      <button class="chip-btn" id="cmpSwapBtn" title="Swap A and B">⇄</button>
      <select id="cmpSelB" class="compare-select cyan">
        ${orgs.map((o) => `<option value="${o.id}" ${o.id === compareState.organB ? 'selected' : ''}>🔵 ${o.name}</option>`).join('')}
      </select>
    </div>

    ${
      m
        ? `
      <div class="info-box clinical-box" style="margin-bottom:9px;">
        <h4>📐 3D Spatial Relationship (${m.a.name} relative to ${m.b.name})</h4>
        <p style="font-size:12.6px;font-weight:700;margin-bottom:4px;">Center-to-Center Distance: <span style="color:var(--accent);">${m.distCm} cm</span></p>
        <p style="font-size:11.6px;"><strong>${m.a.name}</strong> lies <strong>${m.supLabel}</strong>, <strong>${m.antLabel}</strong>, and <strong>${m.latLabel}</strong> relative to <strong>${m.b.name}</strong>.</p>
      </div>
      ${makeAxisCard('Vertical Axis (Superior / Inferior)', m.supLabel, m.dyCm, 'Inferior', 'Superior')}
      ${makeAxisCard('Depth Axis (Anterior / Posterior)', m.antLabel, m.dzCm, 'Posterior', 'Anterior')}
      ${makeAxisCard('Transverse Axis (Right / Left)', m.latLabel, m.dxCm, 'Anat. Right', 'Anat. Left')}
    `
        : ''
    }

    <div class="section-label">Compare Camera Angles</div>
    <div class="chip-grid" style="margin-bottom:10px;">
      <button class="chip-btn" data-ccam="front">Front</button>
      <button class="chip-btn" data-ccam="left">Side</button>
      <button class="chip-btn" data-ccam="top">Axial Top</button>
      <button class="chip-btn" data-ccam="back">Back</button>
    </div>
    <div class="action-row">
      <button class="btn" id="cmpExitBtn">✕ Exit Compare Mode</button>
    </div>
  `;

  document.getElementById('cmpSelA').addEventListener('change', async (e) => {
    compareState.organA = e.target.value;
    await engine.atlasMod.setCompare(compareState.organA, compareState.organB);
    renderComparePanel();
  });
  document.getElementById('cmpSelB').addEventListener('change', async (e) => {
    compareState.organB = e.target.value;
    await engine.atlasMod.setCompare(compareState.organA, compareState.organB);
    renderComparePanel();
  });
  document.getElementById('cmpSwapBtn').addEventListener('click', async () => {
    [compareState.organA, compareState.organB] = [compareState.organB, compareState.organA];
    await engine.atlasMod.setCompare(compareState.organA, compareState.organB);
    renderComparePanel();
  });
  rightPanelBody.querySelectorAll('[data-ccam]').forEach((b) => {
    b.addEventListener('click', () => engine.setCameraPreset(b.dataset.ccam));
  });
  document.getElementById('cmpExitBtn').addEventListener('click', exitCompareMode);
}

// =========================================================================
// RIGHT PANEL RENDERERS
// =========================================================================
function renderAtlasInspector(organId, submeshName = null) {
  if (compareState.active) {
    renderComparePanel();
    return;
  }
  rightPanelTitle.textContent = UI_LABELS[lang].inspectorTitle;

  if (!organId || !NIH_ORGANS[organId]) {
    const sex = engine.atlasMod.state.sex;
    const quickList = NIH_ORGAN_LIST.filter((o) => o.sex === 'both' || o.sex === sex);
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <div class="info-box clinical-box">
        <h4>🏥 NIH Visible Human 3D Atlas (${sex === 'male' ? 'Male' : 'Female'})</h4>
        <p>Press <strong>/</strong> to search any structure, use <strong>◐ Ghost</strong> on systems in the left bar, or launch <strong>⚖️ Compare</strong> &amp; <strong>🩻 Slice View</strong> above! Click any organ for its <strong>Enzyme &amp; NHS Quick-Note</strong>.</p>
      </div>
      <div class="section-label">Quick Explore Organs (Click to Zoom &amp; Inspect)</div>
      <div class="organ-card-list">
        ${quickList
          .map((o) => {
            const bm = lang === 'bm' && BM_ORGANS[o.id] ? ` · ${BM_ORGANS[o.id]}` : '';
            return `
          <div class="organ-card" data-jump="${o.id}">
            <div>
              <div class="organ-card-title">${o.name}${bm}</div>
              <div class="organ-card-sub">${o.latin} · ${lang === 'bm' && BM_SYSTEMS[o.system] ? BM_SYSTEMS[o.system] : o.system}</div>
            </div>
            <span style="color:var(--accent);font-weight:700;">→</span>
          </div>`;
          })
          .join('')}
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-jump]').forEach((card) => {
      card.addEventListener('click', () => {
        activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
        engine.selectOrgan(card.dataset.jump, null, true);
      });
    });
    return;
  }

  const o = NIH_ORGANS[organId];
  const isIso = engine.atlasMod.state.isolatedOrgan === organId;
  const qn = CLINICAL_QUICK_NOTES[organId];
  const bmTitle = lang === 'bm' && BM_ORGANS[organId] ? ` (${BM_ORGANS[organId]})` : '';

  rightPanelBody.innerHTML = `
    ${pinFocusHtml()}
    <span class="badge">${o.system.toUpperCase()} · NIH VISIBLE HUMAN 3D</span>
    <div class="inspect-title">${o.name}${bmTitle}</div>
    <div class="inspect-latin">${o.latin}</div>
    ${submeshName ? `<div class="submesh-badge">Selected Part: ${submeshName}</div>` : ''}
    <p class="inspect-summary">${o.summary}</p>

    <div class="action-row">
      <button class="btn" id="btnPeelOrgan">🙈 Peel</button>
      <button class="btn ${isIso ? 'btn-primary' : ''}" id="btnIsoOrgan">${isIso ? '↩ All' : '🔍 Isolate'}</button>
      <button class="btn" id="btnCmpWith">⚖️ Compare</button>
      <button class="btn" id="btnZoomOrgan">🎯 Zoom</button>
    </div>

    ${
      RADIOLOGY_PROFILES[organId]?.deepDive
        ? `<div class="action-row" style="margin-top:-2px;margin-bottom:9px;">
            <button class="btn btn-primary" id="btnDeepDiveOrgan" style="width:100%;">🔬 Open Close-Up Organ Lab: ${RADIOLOGY_PROFILES[organId].deepDive.label} →</button>
          </div>`
        : ''
    }

    ${
      qn
        ? `<details class="quick-note" open>
            <summary><span>🧪 Critical Bio, Enzymes &amp; NHS / KKM Note</span><span>▾</span></summary>
            <div class="quick-note-body">
              <div><strong>⚙️ Role:</strong> ${qn.job}</div>
              <div><strong>🧬 Enzymes / Markers:</strong> ${qn.enzymes}</div>
              <div><strong>🏥 NHS / KKM Guideline:</strong> ${qn.nhs}</div>
            </div>
          </details>`
        : ''
    }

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
  document.getElementById('btnCmpWith').addEventListener('click', () => {
    compareState.organA = organId;
    if (compareState.organB === organId) compareState.organB = organId === 'heart' ? 'liver' : 'heart';
    enterCompareMode();
  });
  document.getElementById('btnZoomOrgan').addEventListener('click', () => engine.focusOrgan(organId));
  const ddBtn = document.getElementById('btnDeepDiveOrgan');
  if (ddBtn && RADIOLOGY_PROFILES[organId]?.deepDive) {
    ddBtn.addEventListener('click', () => launchOrganDeepDive(organId, RADIOLOGY_PROFILES[organId].deepDive));
  }
}

function renderBoneSkeletonGuide() {
  if (boneState.subMode === 'full_skeleton') {
    rightPanelTitle.textContent = '🦴 Human Skeletal System (206 Bones)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">AXIAL (80) + APPENDICULAR (126) = 206 BONES</span>
      <p class="inspect-summary">Complete 3D articulated human skeleton! Switch between <strong>Anterior</strong> &amp; <strong>Posterior</strong> views below, toggle the body outline, or switch to <strong>Long Bone Cutaway</strong> &amp; <strong>Microscopic Osteon</strong>.</p>
      <div class="info-box clinical-box">
        <h4>206-Bone Exam Breakdown</h4>
        <ul>
          <li><strong>Axial Skeleton (80):</strong> Skull (22) + Ear Ossicles (6) + Hyoid (1) + Vertebral Column (26: C7·T12·L5·Sacrum·Coccyx) + Sternum (1) + 12 Pairs of Ribs (24).</li>
          <li><strong>Appendicular Skeleton (126):</strong> Shoulder Girdle (4: Clavicles + Scapulae) + Upper Limbs (60) + Pelvic Girdle (2) + Lower Limbs (60).</li>
        </ul>
      </div>
      ${(() => {
        if (!boneState.orthoId) boneState.orthoId = 'colles';
        const fx = ORTHO_FRACTURES.find((f) => f.id === boneState.orthoId) || ORTHO_FRACTURES[0];
        const letters = ['A', 'B', 'C'];
        return `
          <div class="section-label">Orthopedic Fractures &amp; Bone Labs (OSCE)</div>
          <div class="chip-grid" style="margin-bottom:6px">
            ${ORTHO_FRACTURES.map((f) => `<button class="chip-btn ${f.id === fx.id ? 'active' : ''}" data-orthoid="${f.id}">${f.short}</button>`).join('')}
          </div>
          <div class="oiia-card" style="border-left-color:#d97706">
            <div class="oiia-title"><span>${fx.title}</span><span class="badge" style="margin:0;font-size:9px">${fx.badge}</span></div>
            <div class="oiia-grid">
              <span class="oiia-k">Pattern</span><span class="oiia-v">${fx.mechanism}</span>
              <span class="oiia-k">Key Sign</span><span class="oiia-v"><strong>${fx.sign}</strong></span>
              <span class="oiia-k">Risk/Mgmt</span><span class="oiia-v">${fx.risk}</span>
            </div>
            <div class="mini-quiz-box" data-oiia-ans="${fx.quiz.ans}" data-oiia-exp="${fx.quiz.exp.replace(/"/g, '&quot;')}">
              <div class="mini-quiz-q">Quick Recall: ${fx.quiz.q}</div>
              <div class="mini-quiz-opts">
                ${fx.quiz.opts.map((opt, idx) => `<button class="mini-quiz-opt" data-mqidx="${idx}">${letters[idx]}. ${opt}</button>`).join('')}
              </div>
              <div class="mini-quiz-fb" style="font-size:11px;margin-top:5px;line-height:1.4;display:none;"></div>
            </div>
          </div>`;
      })()}
      <div class="info-box mnemonic-box">
        <h4>High-Yield Osteology Mnemonics</h4>
        <ul>
          <li><strong>Spine Counts:</strong> <em>"Breakfast at 7 (C), Lunch at 12 (T), Dinner at 5 (L)"</em>.</li>
          <li><strong>#1 Fractured Bone:</strong> Clavicle (middle third).</li>
          <li><strong>Longest &amp; Strongest:</strong> Femur · <strong>Largest Sesamoid:</strong> Patella.</li>
        </ul>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-orthoid]').forEach((b) => {
      b.addEventListener('click', () => {
        boneState.orthoId = b.dataset.orthoid;
        renderBoneSkeletonGuide();
      });
    });
    bindOiiaQuiz(rightPanelBody);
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
  insertModuleQuickNote(boneState.subMode);
}

function renderCranialNerveCard(cnId) {
  const cn = CRANIAL_NERVES_12.find((c) => c.id === cnId) || CRANIAL_NERVES_12[2];
  const letters = ['A', 'B', 'C'];
  return `
    <div class="section-label">Cranial Nerves I–XII &amp; Skull Foramina</div>
    <div class="cn-grid">
      ${CRANIAL_NERVES_12.map((c) => `<button class="cn-chip ${c.id === cn.id ? 'active' : ''}" data-cnid="${c.id}">${c.num}</button>`).join('')}
    </div>
    <div class="oiia-card" style="border-left-color:#7c3aed">
      <div class="oiia-title">
        <span>${cn.num} · ${cn.name}</span>
        <span class="badge" style="margin:0;font-size:9.5px">${cn.modality}</span>
      </div>
      <div class="oiia-grid">
        <span class="oiia-k">Foramen</span><span class="oiia-v">${cn.foramen}</span>
        <span class="oiia-k">Function</span><span class="oiia-v">${cn.function}</span>
        <span class="oiia-k">Lesion</span><span class="oiia-v"><strong>${cn.lesion}</strong></span>
      </div>
      <div class="mini-quiz-box" data-oiia-ans="${cn.quiz.ans}" data-oiia-exp="${cn.quiz.exp.replace(/"/g, '&quot;')}">
        <div class="mini-quiz-q">Quick Recall: ${cn.quiz.q}</div>
        <div class="mini-quiz-opts">
          ${cn.quiz.opts.map((opt, idx) => `<button class="mini-quiz-opt" data-mqidx="${idx}">${letters[idx]}. ${opt}</button>`).join('')}
        </div>
        <div class="mini-quiz-fb" style="font-size:11px;margin-top:5px;line-height:1.4;display:none;"></div>
      </div>
    </div>
  `;
}

function renderNervousGuide() {
  if (!nervousState.cnId) nervousState.cnId = 'cn3';
  if (nervousState.subMode === 'brain_3d') {
    rightPanelTitle.textContent = 'Allen 3D Brain & Cranial Nerves';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">ALLEN INSTITUTE 3D BRAIN · 141 REGIONS · CN I–XII</span>
      <p class="inspect-summary">Hover or click any cortical gyrus on the real <strong>Allen Institute 3D Human Brain</strong>. Toggle <strong>Glass Cortex</strong> below to reveal the deep <strong>Thalamus, Hippocampus, Amygdala &amp; Brainstem</strong>.</p>
      ${renderCranialNerveCard(nervousState.cnId)}
      <div class="info-box clinical-box">
        <h4>High-Yield Neuroanatomy Localization</h4>
        <ul>
          <li><strong>Frontal Lobe:</strong> Primary Motor Cortex (precentral gyrus) &amp; <strong>Broca's Area</strong> (expressive non-fluent aphasia).</li>
          <li><strong>Temporal Lobe:</strong> <strong>Wernicke's Area</strong> (receptive fluent aphasia) + medial <strong>Hippocampus</strong> (memory).</li>
          <li><strong>Cerebellum ("DANISH"):</strong> Dysdiadochokinesia, Ataxia, Nystagmus, Intention tremor, Slurred speech, Hypotonia.</li>
          <li><strong>Circle of Willis:</strong> MCA stroke causes contralateral face/arm weakness + aphasia.</li>
        </ul>
      </div>
    `;
  } else if (nervousState.subMode === 'cns_pns') {
    rightPanelTitle.textContent = 'Full-Body CNS & PNS Pathways';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">GOLD = MOTOR (EFFERENT) · CYAN = SENSORY (AFFERENT)</span>
      <p class="inspect-summary">Real <strong>Allen Brain + NIH CT Spinal Cord</strong> inside a translucent body shell showing live <strong>Motor (Gold)</strong> &amp; <strong>Sensory (Cyan)</strong> action potentials flowing through the Brachial, Vagus &amp; Lumbosacral plexuses.</p>
      ${(() => {
        if (!nervousState.dermId) nervousState.dermId = 'l5s1';
        const dm = DERMATOME_REFLEXES.find((x) => x.id === nervousState.dermId) || DERMATOME_REFLEXES[0];
        return `
          <div class="section-label">Dermatomes &amp; Deep Tendon Reflexes (OSCE)</div>
          <div class="chip-grid" style="margin-bottom:6px">
            ${DERMATOME_REFLEXES.map((x) => `<button class="chip-btn ${x.id === dm.id ? 'active' : ''}" data-dermid="${x.id}">${x.short}</button>`).join('')}
          </div>
          <div class="oiia-card" style="border-left-color:#0284c7">
            <div class="oiia-title"><span>${dm.title}</span><span class="badge" style="margin:0;font-size:9px">${dm.badge}</span></div>
            <div class="oiia-grid">
              <span class="oiia-k">Skin</span><span class="oiia-v">${dm.dermatome}</span>
              <span class="oiia-k">Motor</span><span class="oiia-v">${dm.myotome}</span>
              <span class="oiia-k">Reflex</span><span class="oiia-v"><strong>${dm.reflex}</strong></span>
            </div>
          </div>`;
      })()}
      ${renderCranialNerveCard(nervousState.cnId)}
      <div class="info-box mnemonic-box">
        <h4>Classic Neuro Exam Mnemonics</h4>
        <ul>
          <li><strong>"SAME DAVE":</strong> <strong>S</strong>ensory <strong>A</strong>fferent (Dorsal root) · <strong>M</strong>otor <strong>E</strong>fferent (Ventral root).</li>
          <li><strong>Brachial Plexus (C5–T1):</strong> <em>"Randy Travis Drinks Cold Beer"</em> (Roots → Trunks → Divisions → Cords → Branches).</li>
          <li><strong>Lumbar Puncture Safety:</strong> Adult spinal cord ends at <strong>L1–L2</strong> (Conus Medullaris) → insert needle safely at <strong>L3/L4 or L4/L5</strong>.</li>
        </ul>
      </div>
    `;
  } else {
    rightPanelTitle.textContent = 'Motor Neuron & Synaptic Cleft';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${nervousState.demyelinated ? 'MULTIPLE SCLEROSIS DEMYELINATION (12 m/s)' : 'SALTATORY CONDUCTION (120 m/s)'}</span>
      <p class="inspect-summary">Watch the electrical <strong>Action Potential</strong> leap between <strong>Nodes of Ranvier</strong> and trigger neurotransmitter vesicle release across the <strong>Synaptic Cleft</strong>. Toggle <strong>Demyelination (MS)</strong> below to compare conduction speed.</p>
      <div class="info-box clinical-box">
        <h4>Action Potential Ion Phases (OSCE Classic)</h4>
        <ul>
          <li><strong>Resting Potential (-70 mV):</strong> Maintained by <strong>Na⁺/K⁺-ATPase</strong> (3 Na⁺ out, 2 K⁺ in).</li>
          <li><strong>Depolarization (-55 mV → +30 mV):</strong> Voltage-gated <strong>Na⁺ channels</strong> open rapidly at the Axon Hillock.</li>
          <li><strong>Repolarization:</strong> Na⁺ channels inactivate &amp; voltage-gated <strong>K⁺ channels</strong> open.</li>
          <li><strong>Myelin &amp; Disease:</strong> CNS = <strong>Oligodendrocytes</strong> (damaged in Multiple Sclerosis); PNS = <strong>Schwann Cells</strong> (damaged in Guillain-Barré Syndrome).</li>
        </ul>
      </div>
    `;
  }
  rightPanelBody.querySelectorAll('[data-cnid]').forEach((b) => {
    b.addEventListener('click', () => {
      nervousState.cnId = b.dataset.cnid;
      renderNervousGuide();
    });
  });
  rightPanelBody.querySelectorAll('[data-dermid]').forEach((b) => {
    b.addEventListener('click', () => {
      nervousState.dermId = b.dataset.dermid;
      renderNervousGuide();
    });
  });
  bindOiiaQuiz(rightPanelBody);
  insertModuleQuickNote(nervousState.subMode);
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
      <button class="btn" id="openMaleUrologyFromSurgBtn" title="Open Full 8-Lab Male Urology & WHO/NHS Methods Atlas">♂ 8-Lab Urology Atlas →</button>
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
  const uBtn = document.getElementById('openMaleUrologyFromSurgBtn');
  if (uBtn) uBtn.addEventListener('click', () => openMaleUrology('methods'));
  insertModuleQuickNote('surgical');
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
  if (skinHandState.subMode === 'nail_3d') {
    if (!skinHandState.nailSignId) skinHandState.nailSignId = 'clubbing';
    const ns = NAIL_SIGNS.find((x) => x.id === skinHandState.nailSignId) || NAIL_SIGNS[0];
    rightPanelTitle.textContent = 'Fingernail & Toenail Clinical Lab';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${skinHandState.nailDigit === 'foot' ? 'FOOT / 5 TOES · ~1 MM/MO GROWTH' : 'HAND FINGERNAIL · ~3 MM/MO GROWTH'}</span>
      <p class="inspect-summary"><strong>Left:</strong> 7-Layer Exploded Cutaway (Nail Plate → Bed → Matrix → Dermis → Vessels/Nerves → Distal Phalanx). <strong>Right:</strong> Surface landmarks — switch between <strong>Hand</strong> &amp; <strong>5-Toe Foot</strong> below.</p>
      <div class="section-label">Bedside Nail Signs (OSCE)</div>
      <div class="chip-grid" style="margin-bottom:6px">
        ${NAIL_SIGNS.map((x) => `<button class="chip-btn ${x.id === ns.id ? 'active' : ''}" data-nailsign="${x.id}">${x.short}</button>`).join('')}
      </div>
      <div class="oiia-card" style="border-left-color:#0284c7">
        <div class="oiia-title"><span>${ns.title}</span><span class="badge" style="margin:0;font-size:9px">${ns.badge}</span></div>
        <div class="oiia-grid">
          <span class="oiia-k">Exam Sign</span><span class="oiia-v">${ns.sign}</span>
          <span class="oiia-k">Causes</span><span class="oiia-v"><strong>${ns.causes}</strong></span>
        </div>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-nailsign]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.nailSignId = b.dataset.nailsign;
        renderSkinHandGuide();
      });
    });
  } else if (skinHandState.subMode === 'hair_3d') {
    rightPanelTitle.textContent = '💇 Human Hair Follicle & Keratin';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${skinHandState.hairDamaged ? '⚡ HEAT / BLEACH DAMAGE · CUTICLE SCALES LIFTED!' : '💇 HEALTHY HAIR · FLAT CUTICLE · α-HELIX KERATIN'}</span>
      <p class="inspect-summary"><strong>Left:</strong> Longitudinal 3D <strong>Hair Follicle, Hair Bulb, Vascular Papilla, Sebaceous Gland &amp; Arrector Pili</strong>. <strong>Right:</strong> Telescoping <strong>Cuticle Scales → Cortex → Macrofibril → Microfibril → Protofibril → α-Helix Keratin</strong> + Concentric Root Cross-Section!</p>
      <div class="info-box mnemonic-box">
        <h4>🔬 Hair Layers &amp; Clinical Pearls</h4>
        <ul>
          <li><strong>Cuticle (Outer Shingles):</strong> Flat overlapping tiles lock in shine &amp; moisture — click <strong>⚡ Heat Damage</strong> below to see lifted scales!</li>
          <li><strong>Cortex (80–90% Mass):</strong> Holds <strong>Melanin</strong> pigment &amp; strong <strong>Disulfide (S–S)</strong> + Hydrogen bonds inside spiraling <strong>α-Helix</strong> keratin.</li>
          <li><strong>Growth Cycle:</strong> <strong>Anagen</strong> (active growth 2–6 yr) → <strong>Catagen</strong> (transition) → <strong>Telogen</strong> (shedding); <strong>DHT</strong> miniaturizes follicles in pattern hair loss!</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'skin_histology') {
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
        <h4>Thermoregulation (Hypothalamus Control)</h4>
        <ul>
          <li><strong>When Hot (Sweating):</strong> Sympathetic cholinergic nerves trigger <strong>Eccrine Sweat Glands</strong> (evaporative cooling) &amp; dermal arterioles <strong>vasodilate</strong>.</li>
          <li><strong>When Cold (Goosebumps):</strong> <strong>Arrector Pili muscles</strong> contract to lift hairs upright &amp; dermal vessels <strong>vasoconstrict</strong> to conserve core heat.</li>
        </ul>
      </div>
      ${(() => {
        if (!skinHandState.burnId) skinHandState.burnId = 'depth2';
        const br = SKIN_BURNS.find((x) => x.id === skinHandState.burnId) || SKIN_BURNS[1];
        return `
          <div class="section-label">Burn Depth &amp; Parkland Resuscitation (OSCE)</div>
          <div class="chip-grid" style="margin-bottom:6px">
            ${SKIN_BURNS.map((x) => `<button class="chip-btn ${x.id === br.id ? 'active' : ''}" data-burnid="${x.id}">${x.short}</button>`).join('')}
          </div>
          <div class="oiia-card" style="border-left-color:#dc2626">
            <div class="oiia-title"><span>${br.title}</span><span class="badge" style="margin:0;font-size:9px">${br.badge}</span></div>
            <div class="oiia-grid">
              <span class="oiia-k">Layers</span><span class="oiia-v">${br.layers}</span>
              <span class="oiia-k">Healing</span><span class="oiia-v">${br.healing}</span>
              <span class="oiia-k">Formula</span><span class="oiia-v"><strong>${br.parkland}</strong></span>
            </div>
          </div>`;
      })()}
    `;
    rightPanelBody.querySelectorAll('[data-burnid]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.burnId = b.dataset.burnid;
        renderSkinHandGuide();
      });
    });
  } else if (skinHandState.subMode === 'hand_wrist') {
    if (!skinHandState.handNerveId) skinHandState.handNerveId = 'median';
    const hn = HAND_NERVES.find((x) => x.id === skinHandState.handNerveId) || HAND_NERVES[0];
    const letters = ['A', 'B', 'C'];
    rightPanelTitle.textContent = 'Hand Surgery & Peripheral Nerves';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">PALMAR SURGERY · MEDIAN · ULNAR · RADIAL</span>
      <p class="inspect-summary">Click <strong>Release Carpal Ligament</strong> below to simulate Carpal Tunnel decompression, and test all 3 upper-limb peripheral nerve palsies below.</p>
      <div class="section-label">Hand Peripheral Nerve Palsy Simulator</div>
      <div class="chip-grid" style="margin-bottom:6px">
        ${HAND_NERVES.map((x) => `<button class="chip-btn ${x.id === hn.id ? 'active' : ''}" data-handnerve="${x.id}">${x.short}</button>`).join('')}
      </div>
      <div class="oiia-card" style="border-left-color:#0284c7">
        <div class="oiia-title"><span>${hn.title}</span><span class="badge" style="margin:0;font-size:9px">${hn.badge}</span></div>
        <div class="oiia-grid">
          <span class="oiia-k">Motor</span><span class="oiia-v">${hn.motor}</span>
          <span class="oiia-k">Sensory</span><span class="oiia-v">${hn.sensory}</span>
          <span class="oiia-k">Key Sign</span><span class="oiia-v"><strong>${hn.sign}</strong></span>
        </div>
        <div class="mini-quiz-box" data-oiia-ans="${hn.quiz.ans}" data-oiia-exp="${hn.quiz.exp.replace(/"/g, '&quot;')}">
          <div class="mini-quiz-q">Quick Recall: ${hn.quiz.q}</div>
          <div class="mini-quiz-opts">
            ${hn.quiz.opts.map((opt, idx) => `<button class="mini-quiz-opt" data-mqidx="${idx}">${letters[idx]}. ${opt}</button>`).join('')}
          </div>
          <div class="mini-quiz-fb" style="font-size:11px;margin-top:5px;line-height:1.4;display:none;"></div>
        </div>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-handnerve]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.handNerveId = b.dataset.handnerve;
        renderSkinHandGuide();
      });
    });
    bindOiiaQuiz(rightPanelBody);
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
  } else if (skinHandState.subMode === 'embryology') {
    rightPanelTitle.textContent = '🤰 Fertilization & Pregnancy (Day 0 → 40w)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">DAY 0–9 IMPLANTATION CUTAWAY · 40-WEEK GESTATION</span>
      <p class="inspect-summary"><strong>Week 1 View:</strong> Realistic cutaway of the <strong>Ovary → Fallopian Tube → Uterine Endometrium</strong> showing every Day 0–9 stage in 3D! Slide past Week 4 (or press <strong>▶ Play</strong>) to watch full 40-week fetal growth &amp; Cephalic birth!</p>
      <div class="info-box mnemonic-box">
        <h4>🔬 Day 0 → Day 9 Step-by-Step (Week 1 Cutaway!)</h4>
        <ul>
          <li><strong>Ovulation &amp; Day 0 (Ampulla):</strong> LH surge ruptures the Graafian Follicle → Fimbriae sweep Oocyte into the Fallopian Ampulla; animated <strong>Spermatozoa</strong> swim upstream to fertilize it (Cortical Reaction blocks polyspermy!).</li>
          <li><strong>Days 1–4 (Zygote → Cleavage → Morula):</strong> 2 Pronuclei fuse (46 chr.) → <strong>2-Cell → 4-Cell → 8-Cell → 16-Cell Compacted Morula</strong> swept down ciliated mucosa into the Uterus.</li>
          <li><strong>Days 5–7 (Blastocyst &amp; Hatching):</strong> Outer <strong>Trophectoderm</strong> (future Placenta), hollow <strong>Blastocoel</strong> &amp; cyan <strong>Inner Cell Mass</strong> (future Baby) hatch out of the split <strong>Zona Pellucida</strong>!</li>
          <li><strong>Days 8–9 (Implantation &amp; β-hCG):</strong> Syncytiotrophoblasts burrow into the crimson <strong>Endometrium</strong> secreting gold <strong>β-hCG</strong> (positive pregnancy test!) while the <strong>Epiblast + Hypoblast</strong> Bilaminar Disc forms!</li>
        </ul>
      </div>
      <div class="info-box clinical-box">
        <h4>🗓️ Weeks 6–40 Fetal Milestones</h4>
        <ul>
          <li><strong>Weeks 6–12:</strong> Heart beats (~150 BPM), Neural Tube closes (<strong>Folic Acid!</strong>), Placenta &amp; 3-vessel <strong>Umbilical Cord ("AVA")</strong> take over.</li>
          <li><strong>Week 20–30:</strong> NHS Anomaly Scan (20w); Type II pneumocytes synthesize <strong>DPPC Lung Surfactant</strong> (~30w).</li>
          <li><strong>Week 40 Birth:</strong> Head-down (<strong>Cephalic Vertex</strong>) in real CT Female Pelvis; <strong>Oxytocin</strong> dilates Cervix to 10 cm!</li>
        </ul>
      </div>
    `;
  } else if (skinHandState.subMode === 'spermatogenesis') {
    rightPanelTitle.textContent = '🧬 Spermatogenesis & Meiosis (3D)';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">TESTIS · SEMINIFEROUS TUBULE · MEIOSIS I &amp; II (64–74 DAYS)</span>
      <p class="inspect-summary"><strong>What you are seeing in 3D:</strong> <strong>LEFT</strong> = Cutaway Testis, coiled Seminiferous Tubules &amp; Epididymis; <strong>CENTER</strong> = Magnified Seminiferous Tubule Cross-Section; <strong>RIGHT</strong> = Meiosis I &amp; II Cascade (1×2n → 4 Mature Sperm!).</p>
      <div class="info-box mnemonic-box">
        <h4>🎨 Step-by-Step Guide (Left → Center → Right)</h4>
        <ul>
          <li><strong>1. Testis &amp; Epididymis (Left):</strong> ~250 lobules hold coiled <strong>Seminiferous Tubules</strong> draining via <strong>Rete Testis → Epididymis</strong> (where sperm gain motility!) → <strong>Vas Deferens</strong> (Pathway: <em>"SEVEN UP"</em>). Blue <strong>Pampiniform Plexus</strong> cools testes to ~35°C!</li>
          <li><strong>2. Tubule Cross-Section (Center):</strong> Gold interstitial <strong>Leydig Cells</strong> (LH → Testosterone) sit outside the purple <strong>Basement Membrane</strong>; peach <strong>Sertoli Nurse Cells</strong> (FSH → ABP &amp; Blood-Testis Barrier) cradle germ cells maturing inward into the central <strong>Lumen</strong>!</li>
          <li><strong>3. Meiosis I &amp; II Tree (Right):</strong> Blue <strong>Spermatogonium (2n=46)</strong> → Mitosis → pink <strong>Primary Spermatocyte (2n)</strong> → <em>Meiosis I</em> → 2 purple <strong>Secondary Spermatocytes (n=23)</strong> → <em>Meiosis II</em> → 4 <strong>Spermatids (n)</strong> → <em>Spermiogenesis</em> → <strong>4 Mature Spermatozoa</strong>!</li>
          <li><strong>4. Mature Sperm Anatomy:</strong> Gold <strong>Acrosome Cap</strong> (enzymes to penetrate egg) · Violet <strong>Nucleus Head</strong> (23 chromosomes) · Orange <strong>Mitochondrial Midpiece</strong> (ATP energy) · Blue <strong>Motile Flagellum</strong>!</li>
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
      <div class="action-row" style="margin-bottom:10px;">
        <button class="btn btn-primary" id="openMaleUrologyFromReproBtn">♂ Open Full 8-Lab Male Urology 3D Atlas →</button>
      </div>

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
    const muBtn = document.getElementById('openMaleUrologyFromReproBtn');
    if (muBtn) muBtn.addEventListener('click', () => openMaleUrology('compare'));
  } else if (skinHandState.subMode === 'eye_3d') {
    rightPanelTitle.textContent = 'Human Eye · 6-Muscle Gaze & Optics';
    const palsyNote =
      skinHandState.eyePalsy === 'cn3'
        ? '<strong>CN III (Oculomotor) Palsy:</strong> Unopposed Lateral Rectus (CN VI) + Superior Oblique (CN IV) pull the eye <strong>"Down &amp; Out"</strong> with upper eyelid <strong>Ptosis</strong> and a <strong>blown dilated pupil</strong> (watch out for PCom aneurysm!).'
        : skinHandState.eyePalsy === 'cn4'
        ? '<strong>CN IV (Trochlear) Palsy:</strong> Paralyzed Superior Oblique causes upward drift (hypertropia) &amp; vertical diplopia when looking down-in (reading or walking downstairs!).'
        : skinHandState.eyePalsy === 'cn6'
        ? '<strong>CN VI (Abducens) Palsy:</strong> Paralyzed Lateral Rectus prevents abduction outward — eye turns medially (esotropia) with horizontal diplopia!'
        : 'Click any gaze direction below to watch the active extraocular agonist glow bright crimson and steer the right eyeball. Formula: <strong>LR6 · SO4 · Rest CN III</strong>.';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${skinHandState.eyeMode === 'gaze' ? 'EXTRAOCULAR MUSCLES · CN III / IV / VI' : 'OPTICS CROSS-SECTION · REFRACTION'}</span>
      <p class="inspect-summary">${palsyNote}</p>

      ${
        skinHandState.eyeMode === 'gaze'
          ? `<div class="section-label">6 Cardinal Directions of Gaze (Right Eye)</div>
             <div class="gaze-pad">
               <button class="gaze-btn ${skinHandState.eyeGaze === 'up_out' ? 'active' : ''}" data-gaze="up_out">↖ Up-Out (SR)</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'up' ? 'active' : ''}" data-gaze="up">↑ Up</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'up_in' ? 'active' : ''}" data-gaze="up_in">↗ Up-In (IO)</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'out' ? 'active' : ''}" data-gaze="out">← Out (LR · VI)</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'center' ? 'active' : ''}" data-gaze="center">● Center</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'in' ? 'active' : ''}" data-gaze="in">→ In (MR · III)</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'down_out' ? 'active' : ''}" data-gaze="down_out">↙ Down-Out (IR)</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'down' ? 'active' : ''}" data-gaze="down">↓ Down</button>
               <button class="gaze-btn ${skinHandState.eyeGaze === 'down_in' ? 'active' : ''}" data-gaze="down_in">↘ Down-In (SO · IV)</button>
             </div>

             <div class="section-label">Muscle O·I·I·A Reference &amp; Quick Recall</div>
             <div class="chip-grid" style="margin-bottom:6px">
               <button class="chip-btn ${skinHandState.eyeOiiaKey === 'lateral_rectus' ? 'active' : ''}" data-eoiia="lateral_rectus">LR (VI)</button>
               <button class="chip-btn ${skinHandState.eyeOiiaKey === 'medial_rectus' ? 'active' : ''}" data-eoiia="medial_rectus">MR (III)</button>
               <button class="chip-btn ${skinHandState.eyeOiiaKey === 'superior_rectus' ? 'active' : ''}" data-eoiia="superior_rectus">SR (III)</button>
               <button class="chip-btn ${skinHandState.eyeOiiaKey === 'inferior_rectus' ? 'active' : ''}" data-eoiia="inferior_rectus">IR (III)</button>
               <button class="chip-btn ${skinHandState.eyeOiiaKey === 'superior_oblique' ? 'active' : ''}" data-eoiia="superior_oblique">SO (IV)</button>
               <button class="chip-btn ${skinHandState.eyeOiiaKey === 'inferior_oblique' ? 'active' : ''}" data-eoiia="inferior_oblique">IO (III)</button>
             </div>
             ${renderOiiaPocketCard(skinHandState.eyeOiiaKey)}`
          : `<div class="info-box clinical-box">
               <h4>High-Yield Eye Optics &amp; Pathology</h4>
               <ul>
                 <li><strong>Cornea &amp; Lens:</strong> Focus incoming light sharply onto the cone-packed <strong>Fovea</strong>. Clouding of the lens = <strong>Cataract</strong>.</li>
                 <li><strong>Glaucoma:</strong> Raised intraocular pressure compressing the <strong>Optic Nerve (CN II)</strong> head (cupping).</li>
                 <li><strong>Papilledema:</strong> Optic disc swelling caused by raised intracranial pressure.</li>
               </ul>
             </div>`
      }
    `;
    rightPanelBody.querySelectorAll('[data-gaze]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.eyeGaze = b.dataset.gaze;
        engine.skinHandMod.setParams({ eyeGaze: skinHandState.eyeGaze });
        renderSkinHandGuide();
      });
    });
    rightPanelBody.querySelectorAll('[data-eoiia]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.eyeOiiaKey = b.dataset.eoiia;
        renderSkinHandGuide();
      });
    });
    bindOiiaQuiz(rightPanelBody);
  } else if (skinHandState.subMode === 'ear_3d') {
    if (!skinHandState.earTest) skinHandState.earTest = 'normal';
    const rwCases = {
      normal: {
        label: 'Normal Hearing (Bilateral)',
        weber: 'MIDLINE (Equal in both ears)',
        rinneR: 'POSITIVE (AC > BC)',
        rinneL: 'POSITIVE (AC > BC)',
        cause: 'Intact external canal, eardrum, 3 ossicles (Malleus·Incus·Stapes), Cochlea & CN VIII.',
      },
      conductive_r: {
        label: 'Right Conductive Loss (Wax / Otitis / Otosclerosis)',
        weber: 'LATERALIZES TO RIGHT (Affected Ear!)',
        rinneR: 'NEGATIVE (BC > AC — Abnormal!)',
        rinneL: 'POSITIVE (AC > BC)',
        cause: 'Blocked air conduction removes ambient noise masking → bone vibration sounds LOUDER in the blocked right ear!',
      },
      snhl_r: {
        label: 'Right Sensorineural Loss (Cochlea / CN VIII)',
        weber: 'LATERALIZES TO LEFT (Healthy Ear!)',
        rinneR: 'POSITIVE (AC > BC, both reduced)',
        rinneL: 'POSITIVE (AC > BC)',
        cause: 'Damaged right cochlear hair cells or Vestibular Schwannoma (CN VIII) → sound is heard louder in the healthy left ear!',
      },
    };
    const rw = rwCases[skinHandState.earTest] || rwCases.normal;
    rightPanelTitle.textContent = 'Human Ear · ENT & Tuning Fork Lab';
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">OUTER · MIDDLE · INNER EAR · 512 Hz OSCE</span>
      <p class="inspect-summary">Trace sound waves from <strong>Pinna → Ear Canal → Tympanic Membrane → Malleus · Incus · Stapes → Cochlea → CN VIII</strong>, and test bedside hearing loss below.</p>
      <div class="section-label">512 Hz Rinne &amp; Weber Simulator</div>
      <div class="chip-grid" style="margin-bottom:6px">
        <button class="chip-btn ${skinHandState.earTest === 'normal' ? 'active' : ''}" data-eartest="normal">Normal</button>
        <button class="chip-btn ${skinHandState.earTest === 'conductive_r' ? 'active' : ''}" data-eartest="conductive_r">R Conductive</button>
        <button class="chip-btn ${skinHandState.earTest === 'snhl_r' ? 'active' : ''}" data-eartest="snhl_r">R Sensorineural</button>
      </div>
      <div class="oiia-card" style="border-left-color:#0284c7">
        <div class="oiia-title"><span>${rw.label}</span></div>
        <div class="oiia-grid">
          <span class="oiia-k">Weber</span><span class="oiia-v"><strong>${rw.weber}</strong></span>
          <span class="oiia-k">Rinne (R)</span><span class="oiia-v">${rw.rinneR}</span>
          <span class="oiia-k">Rinne (L)</span><span class="oiia-v">${rw.rinneL}</span>
          <span class="oiia-k">Mechanism</span><span class="oiia-v">${rw.cause}</span>
        </div>
        <div class="mini-quiz-box" data-oiia-ans="0" data-oiia-exp="Weber lateralizing to the RIGHT + Negative Rinne (BC > AC) on the RIGHT confirms Right Conductive Hearing Loss (e.g., impacted cerumen or otitis media).">
          <div class="mini-quiz-q">Quick Recall: A 512 Hz Weber test lateralizes to the RIGHT ear, and Rinne on the right shows BC &gt; AC. Diagnosis?</div>
          <div class="mini-quiz-opts">
            <button class="mini-quiz-opt" data-mqidx="0">A. Right Conductive Hearing Loss</button>
            <button class="mini-quiz-opt" data-mqidx="1">B. Right Sensorineural Hearing Loss</button>
            <button class="mini-quiz-opt" data-mqidx="2">C. Left Conductive Hearing Loss</button>
          </div>
          <div class="mini-quiz-fb" style="font-size:11px;margin-top:5px;line-height:1.4;display:none;"></div>
        </div>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-eartest]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.earTest = b.dataset.eartest;
        renderSkinHandGuide();
      });
    });
    bindOiiaQuiz(rightPanelBody);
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
  insertModuleQuickNote(skinHandState.subMode);
}

// Interactive 17-Segment AHA Polar Bull's-Eye Wall Motion Map Renderer + Hit Tester
function drawAhaBullseye(canvas, territoryId, selectedSegId = null) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = 244;
  if (canvas.width !== size * dpr) {
    canvas.width = size * dpr;
    canvas.height = size * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const R = { basal: [73, 102], mid: [45, 73], apical: [21, 45], apex: [0, 21] };
  const pres = CORONARY_PRESETS[territoryId] || CORONARY_PRESETS.normal;
  const scoreColor = (sc) => (sc === 3 ? '#dc2626' : sc === 2 ? '#d97706' : '#0f766e');
  const toRad = (deg) => ((deg - 90) * Math.PI) / 180; // 0° = 12 o'clock (Anterior)

  // Subtle dark polar backdrop
  ctx.beginPath();
  ctx.arc(cx, cy, 106, 0, Math.PI * 2);
  ctx.fillStyle = '#0b1220';
  ctx.fill();

  AHA_17_SEGMENTS.forEach((seg) => {
    const [rIn, rOut] = R[seg.ring];
    const sc = pres.scores[seg.id] || 1;
    const isSel = seg.id === selectedSegId;

    ctx.beginPath();
    if (seg.ring === 'apex') {
      ctx.arc(cx, cy, rOut, 0, Math.PI * 2);
    } else {
      const a0 = toRad(seg.a0);
      const a1 = toRad(seg.a1);
      ctx.arc(cx, cy, rOut, a0, a1, false);
      ctx.arc(cx, cy, rIn, a1, a0, true);
      ctx.closePath();
    }
    ctx.fillStyle = scoreColor(sc);
    ctx.fill();
    ctx.lineWidth = isSel ? 2.6 : 1.3;
    ctx.strokeStyle = isSel ? '#ffffff' : 'rgba(15,23,42,0.92)';
    ctx.stroke();

    // Segment number label
    const rMid = seg.ring === 'apex' ? 0 : (rIn + rOut) / 2;
    const midDeg = (seg.a0 + seg.a1) / 2;
    const tx = cx + Math.cos(toRad(midDeg)) * rMid;
    const ty = cy + Math.sin(toRad(midDeg)) * rMid;
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(seg.id), tx, ty);
  });

  // Anatomical orientation cardinal markers
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 9.5px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANT (LAD)', cx, 10);
  ctx.fillText('INF (RCA)', cx, size - 8);
  ctx.save();
  ctx.translate(10, cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('SEPT', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(size - 10, cy);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('LAT (LCx)', 0, 0);
  ctx.restore();
}

function hitTestAhaBullseye(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * 244 - 122;
  const y = ((clientY - rect.top) / rect.height) * 244 - 122;
  const r = Math.hypot(x, y);
  if (r > 102) return null;
  if (r <= 21) return AHA_17_SEGMENTS.find((s) => s.id === 17);
  const ring = r <= 45 ? 'apical' : r <= 73 ? 'mid' : 'basal';
  let deg = (Math.atan2(y, x) * 180) / Math.PI + 90; // 0° = top, clockwise
  if (deg < -180) deg += 360;
  if (deg > 225) deg -= 360;
  return (
    AHA_17_SEGMENTS.find((s) => {
      if (s.ring !== ring) return false;
      const check = (d) => d >= s.a0 && d <= s.a1;
      return check(deg) || check(deg + 360) || check(deg - 360);
    }) || null
  );
}

function renderBloodGuide() {
  if (bloodState.viewMode === 'pocus_echo') {
    const pv = POCUS_VIEWS[bloodState.pocusView] || POCUS_VIEWS.plax;
    const pres = CORONARY_PRESETS[bloodState.pocusTerritory] || CORONARY_PRESETS.normal;
    const activeImg = bloodState.pocusAltImg && pv.altImgUrl ? pv.altImgUrl : pv.imgUrl;
    const selSeg = bloodState.pocusSelectedSeg ? AHA_17_SEGMENTS.find((s) => s.id === bloodState.pocusSelectedSeg) : null;
    const selScore = selSeg ? pres.scores[selSeg.id] || 1 : null;
    const scoreWord = selScore === 3 ? 'Akinetic (Score 3 · Infarcted)' : selScore === 2 ? 'Hypokinetic (Score 2 · Ischemic)' : 'Normokinetic (Score 1 · Normal)';
    const pq = POCUS_QUIZ_BANK[bloodState.pocusQuizIdx % POCUS_QUIZ_BANK.length];

    rightPanelTitle.textContent = `Cardiac POCUS · ${pv.short}`;
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${pv.badge}</span>
      <div class="pocus-echo-frame">
        <div class="pocus-echo-bar">
          <span class="pocus-echo-tag">${pv.short} · ${bloodState.pocusAltImg ? pv.altLabel : 'LIVE CLINICAL LOOP'}</span>
          <div class="pocus-echo-tools">
            ${pv.altImgUrl ? `<button class="chip-btn ${bloodState.pocusAltImg ? 'active' : ''}" id="pocusAltBtn" style="padding:2px 7px;font-size:10px">${bloodState.pocusAltImg ? 'Live Loop' : pv.altLabel}</button>` : ''}
            <button class="chip-btn ${bloodState.pocusInvert ? 'active' : ''}" id="pocusInvBtn" style="padding:2px 7px;font-size:10px">Invert</button>
          </div>
        </div>
        <div class="pocus-echo-img-wrap">
          <img id="pocusEchoImg" src="${activeImg}" alt="${pv.name} clinical echocardiogram" style="${bloodState.pocusInvert ? 'filter:invert(1) contrast(1.1);' : ''}" />
        </div>
        <div class="pocus-echo-credit">${pv.credit}</div>
      </div>

      <div class="oiia-card" style="border-left-color:#0ea5e9">
        <div class="oiia-title"><span>${pv.name}</span></div>
        <div class="oiia-grid">
          <span class="oiia-k">Probe</span><span class="oiia-v">${pv.probeSite}</span>
          <span class="oiia-k">Marker</span><span class="oiia-v"><strong>${pv.marker}</strong></span>
          <span class="oiia-k">Anatomy</span><span class="oiia-v">${pv.structures}</span>
        </div>
        <div style="font-size:10.9px;color:var(--text-muted);margin-top:5px;line-height:1.42">${pv.pearl}</div>
      </div>

      <div class="section-label">17-Segment AHA Wall Motion &amp; Coronary Territory</div>
      <div class="chip-grid" style="margin-bottom:6px">
        ${Object.values(CORONARY_PRESETS)
          .map((c) => `<button class="chip-btn ${c.id === pres.id ? 'active' : ''}" data-pterr="${c.id}">${c.short}</button>`)
          .join('')}
      </div>
      <div class="pocus-aha-card">
        <div class="pocus-metrics-row">
          <div class="pocus-metric">
            <span class="pocus-m-lbl">LVEF</span>
            <span class="pocus-m-val" style="color:${pres.color}">${pres.lvef}%</span>
          </div>
          <div class="pocus-metric">
            <span class="pocus-m-lbl">WMSI</span>
            <span class="pocus-m-val" style="color:${pres.color}">${pres.wmsi}</span>
          </div>
          <div class="pocus-metric" style="flex:1.6">
            <span class="pocus-m-lbl">12-Lead ECG Match</span>
            <span class="pocus-m-sub">${pres.ecgLeads}</span>
          </div>
        </div>
        <div class="pocus-bullseye-wrap">
          <canvas id="ahaBullseyeCanvas" width="244" height="244" title="Click any of the 17 AHA segments to inspect"></canvas>
        </div>
        <div class="pocus-legend">
          <span><i style="background:#0f766e"></i>1 Normokinetic</span>
          <span><i style="background:#d97706"></i>2 Hypokinetic</span>
          <span><i style="background:#dc2626"></i>3 Akinetic</span>
        </div>
        <div class="pocus-seg-readout" id="pocusSegReadout">
          ${
            selSeg
              ? `<strong>Seg ${selSeg.id} — ${selSeg.name}</strong> (${selSeg.artery} Territory): <span>${scoreWord}</span>`
              : `<strong>${pres.title}:</strong> ${pres.summary} <em>(Tap any segment 1–17 above!)</em>`
          }
        </div>
        ${
          pres.id !== 'normal'
            ? `<button class="btn" id="pocusJumpEcgBtn" style="width:100%;margin-top:6px;font-size:11px;padding:6px 10px">Inspect Tombstone ST-Elevation on Live ECG &amp; Valves →</button>`
            : ''
        }
      </div>

      <div class="mini-quiz-box" id="pocusQuizBox">
        <div class="oiia-title" style="margin-bottom:4px">
          <span>POCUS Spotter (${(bloodState.pocusQuizIdx % POCUS_QUIZ_BANK.length) + 1}/${POCUS_QUIZ_BANK.length})</span>
          <button class="chip-btn" id="pocusNextQBtn" style="padding:2px 7px;font-size:10px">Next Q →</button>
        </div>
        <div class="mini-quiz-q">${pq.q}</div>
        <div class="mini-quiz-opts">
          ${pq.opts.map((opt, idx) => `<button class="mini-quiz-opt" data-pq-idx="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`).join('')}
        </div>
        <div class="mini-quiz-fb" id="pocusQuizFb" style="margin-top:5px;font-size:11px;color:var(--text-muted);display:none;"></div>
      </div>
    `;

    const bullCanvas = document.getElementById('ahaBullseyeCanvas');
    drawAhaBullseye(bullCanvas, pres.id, bloodState.pocusSelectedSeg);
    if (bullCanvas) {
      bullCanvas.addEventListener('click', (ev) => {
        const hit = hitTestAhaBullseye(bullCanvas, ev.clientX, ev.clientY);
        if (!hit) return;
        bloodState.pocusSelectedSeg = hit.id;
        drawAhaBullseye(bullCanvas, pres.id, hit.id);
        const sc = pres.scores[hit.id] || 1;
        const sw = sc === 3 ? 'Akinetic (Score 3 · Infarcted)' : sc === 2 ? 'Hypokinetic (Score 2 · Ischemic)' : 'Normokinetic (Score 1 · Normal)';
        const ro = document.getElementById('pocusSegReadout');
        if (ro) ro.innerHTML = `<strong>Seg ${hit.id} — ${hit.name}</strong> (${hit.artery} Territory): <span>${sw}</span>`;
      });
    }

    const altBtn = document.getElementById('pocusAltBtn');
    if (altBtn) {
      altBtn.addEventListener('click', () => {
        bloodState.pocusAltImg = !bloodState.pocusAltImg;
        renderBloodGuide();
      });
    }
    const invBtn = document.getElementById('pocusInvBtn');
    if (invBtn) {
      invBtn.addEventListener('click', () => {
        bloodState.pocusInvert = !bloodState.pocusInvert;
        renderBloodGuide();
      });
    }
    rightPanelBody.querySelectorAll('[data-pterr]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.pocusTerritory = b.dataset.pterr;
        bloodState.pocusSelectedSeg = null;
        engine.bloodMod.setParams({ pocusTerritory: bloodState.pocusTerritory });
        renderBloodGuide();
        renderBottomDock();
      });
    });
    const jumpEcg = document.getElementById('pocusJumpEcgBtn');
    if (jumpEcg) {
      jumpEcg.addEventListener('click', () => {
        bloodState.viewMode = 'ecg_valves';
        bloodState.rhythm = 'stemi';
        engine.bloodMod.setParams({ viewMode: 'ecg_valves', rhythm: 'stemi' });
        engine.setCameraPreset('ecg');
        renderBloodGuide();
        renderBottomDock();
      });
    }
    const nextQ = document.getElementById('pocusNextQBtn');
    if (nextQ) {
      nextQ.addEventListener('click', () => {
        bloodState.pocusQuizIdx = (bloodState.pocusQuizIdx + 1) % POCUS_QUIZ_BANK.length;
        renderBloodGuide();
      });
    }
    const qBox = document.getElementById('pocusQuizBox');
    if (qBox) {
      const fb = document.getElementById('pocusQuizFb');
      qBox.querySelectorAll('[data-pq-idx]').forEach((optBtn) => {
        optBtn.addEventListener('click', () => {
          const picked = parseInt(optBtn.dataset.pqIdx, 10);
          qBox.querySelectorAll('[data-pq-idx]').forEach((ob, oi) => {
            ob.classList.remove('correct', 'wrong');
            if (oi === pq.ans) ob.classList.add('correct');
            else if (oi === picked && picked !== pq.ans) ob.classList.add('wrong');
          });
          if (fb) {
            fb.style.display = 'block';
            fb.innerHTML = picked === pq.ans ? `<strong>Correct!</strong> ${pq.exp}` : `<strong>Review:</strong> ${pq.exp}`;
          }
        });
      });
    }
    insertModuleQuickNote('blood');
    return;
  }
  if (bloodState.viewMode === 'ecg_valves') {
    rightPanelTitle.textContent = 'Heart Conduction, Valves & ECG';
    const rhythmMeta = {
      sinus: {
        badge: 'NORMAL SINUS RHYTHM · SA → AV → HIS → PURKINJE',
        bpm: bloodState.bpm,
        color: '#34d399',
        pearl: '<strong>Normal Sinus:</strong> Upright P before every narrow QRS; PR 120–200 ms; regular R-R intervals.',
      },
      afib: {
        badge: 'ATRIAL FIBRILLATION · ABSENT P WAVES · IRREGULAR QRS',
        bpm: 118,
        color: '#fbbf24',
        pearl: '<strong>AFib Management:</strong> Rate control (β-blocker/diltiazem) + calculate <strong>CHA₂DS₂-VASc</strong> score for anticoagulation (DOAC) to prevent embolic stroke!',
      },
      avblock: {
        badge: '3RD-DEGREE AV BLOCK · COMPLETE DISSOCIATION (38 BPM)',
        bpm: 38,
        color: '#fbbf24',
        pearl: '<strong>Complete Heart Block:</strong> P waves and QRS march completely independently — urgent <strong>Atropine / Transcutaneous Pacing → Permanent Pacemaker</strong>!',
      },
      stemi: {
        badge: 'ACUTE STEMI · CONVEX TOMBSTONE ST ELEVATION',
        bpm: 98,
        color: '#f87171',
        pearl: '<strong>Acute STEMI (NICE NG185 / KKM CPG):</strong> Transmural coronary occlusion — <strong>Aspirin 300 mg + P2Y12</strong>; Primary PCI <strong>≤90 min</strong> direct (<strong>≤120 min</strong> transfer), or Fibrinolysis <strong>≤30 min</strong> Door-to-Needle (+ pharmaco-invasive transfer)!',
      },
      vtach: {
        badge: 'VENTRICULAR TACHYCARDIA · WIDE COMPLEX (165 BPM)',
        bpm: 165,
        color: '#f87171',
        pearl: '<strong>VTach Emergency (ALS):</strong> Check pulse! Pulseless VT = <strong>Immediate Defibrillation + CPR</strong>; unstable with pulse = Synchronized DC Cardioversion.',
      },
    };
    const rm = rhythmMeta[bloodState.rhythm] || rhythmMeta.sinus;
    if (!bloodState.murmurId) bloodState.murmurId = 'as';
    const mm = HEART_MURMURS.find((x) => x.id === bloodState.murmurId) || HEART_MURMURS[0];
    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${rm.badge}</span>
      <div class="icu-monitor">
        <div class="icu-monitor-head" style="color:${rm.color}">
          <span>LEAD II · 25 mm/s</span>
          <span class="icu-sound-pill" id="ecgSoundBadge">S1 LUB</span>
          <span id="ecgBpmReadout" style="font-size:12.5px;font-weight:800">${rm.bpm} BPM</span>
        </div>
        <canvas id="liveEcgCanvas" width="320" height="86" style="width:100%;height:86px;display:block;border-radius:6px;"></canvas>
      </div>
      <div class="info-box ${bloodState.rhythm === 'stemi' || bloodState.rhythm === 'vtach' ? 'warn-box' : 'clinical-box'}">
        <h4>Clinical Telemetry Interpretation</h4>
        <p>${rm.pearl}</p>
      </div>

      <div class="section-label">Stethoscope Auscultation &amp; Phonocardiogram</div>
      <div class="chip-grid" style="margin-bottom:6px">
        ${HEART_MURMURS.map((x) => `<button class="chip-btn ${x.id === mm.id ? 'active' : ''}" data-murm="${x.id}">${x.short}</button>`).join('')}
      </div>
      <div class="oiia-card" style="border-left-color:#0284c7">
        <div class="oiia-title">
          <span>${mm.name}</span>
          <button class="chip-btn ${stethoscope.playing ? 'active' : ''}" id="stethPlayBtn" style="padding:2px 8px;font-size:10px">${stethoscope.playing ? 'Stop Audio' : 'Play Stethoscope'}</button>
        </div>
        <canvas id="phonoCanvas" width="300" height="58" style="width:100%;height:58px;display:block;border-radius:7px;margin:4px 0 6px;border:1px solid rgba(56,189,248,0.28);"></canvas>
        <div class="oiia-grid">
          <span class="oiia-k">Site</span><span class="oiia-v"><strong>${mm.site}</strong></span>
          <span class="oiia-k">Pattern</span><span class="oiia-v">${mm.timing}</span>
          <span class="oiia-k">Clues</span><span class="oiia-v">${mm.radiates}</span>
        </div>
        <div style="font-size:10.9px;color:var(--text-muted);margin-top:5px;line-height:1.42">${mm.pearl}</div>
      </div>

      <div class="info-box mnemonic-box">
        <h4>Step-by-Step ECG &amp; Heart Sounds (OSCE #1)</h4>
        <ul>
          <li><strong>P Wave (SA Node):</strong> Right Atrium pacemaker fires → both Atria contract. Lost in <strong>Atrial Fibrillation</strong>.</li>
          <li><strong>PR Interval (AV Node):</strong> 0.12–0.20s delay lets Ventricles fill. Broken in <strong>3rd-Degree AV Block</strong>.</li>
          <li><strong>QRS Complex · S1 ("Lub"):</strong> Bundle of His &amp; Purkinje fibers fire Ventricles → <strong>Mitral &amp; Tricuspid Valves</strong> snap shut.</li>
          <li><strong>ST Segment &amp; T Wave · S2 ("Dub"):</strong> ST elevation = acute transmural ischemia (<strong>STEMI</strong>); T-wave end = <strong>Aortic &amp; Pulmonary Valves</strong> snap shut.</li>
        </ul>
      </div>
    `;
    drawPhonocardiogram(document.getElementById('phonoCanvas'), mm.id);
    rightPanelBody.querySelectorAll('[data-murm]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.murmurId = b.dataset.murm;
        stethoscope.setMurmur(bloodState.murmurId);
        renderBloodGuide();
      });
    });
    const spBtn = document.getElementById('stethPlayBtn');
    if (spBtn) {
      spBtn.addEventListener('click', () => {
        if (stethoscope.playing) stethoscope.stop();
        else stethoscope.start(bloodState.murmurId);
        renderBloodGuide();
      });
    }
    insertModuleQuickNote('blood');
    return;
  }
  rightPanelTitle.textContent = 'Full-Body Circulation & Hemodynamics';
  rightPanelBody.innerHTML = `
    ${pinFocusHtml()}
    <span class="badge">ARTERIAL (RED) · VENOUS (BLUE) · FULL-BODY</span>
    <p class="inspect-summary">Glowing <strong>oxygenated arteries (red)</strong> and <strong>deoxygenated veins (blue)</strong> flow across the entire human body. Click <strong>Heart ECG &amp; Valves</strong> below to inspect live electrical conduction, STEMI/VTach/AFib waveforms, and animated 4-valve mechanics.</p>
    <div class="info-box clinical-box">
      <h4>Clinical Pulse Points Shown</h4>
      <ul>
        <li><strong>Carotid Artery (Neck)</strong> — emergency central pulse check</li>
        <li><strong>Brachial Artery (Arm)</strong> — blood pressure cuff auscultation site</li>
        <li><strong>Radial Artery (Wrist/Hand)</strong> — routine peripheral pulse rate</li>
        <li><strong>Femoral &amp; Dorsalis Pedis (Leg/Foot)</strong> — peripheral vascular exam</li>
      </ul>
    </div>
    <div class="info-box">
      <h4>Hemodynamics Formula</h4>
      <p><strong>CO = Heart Rate (HR) × Stroke Volume (SV)</strong>. Slide BPM from Sleep (55) to Exercise (140) to watch full-body blood velocity surge.</p>
    </div>
  `;
  insertModuleQuickNote('blood');
}

function renderPhysioGuide() {
  if (physioState.sub === 'endo_immune') {
    if (physioState.endoImmSub === 'endocrine') {
      rightPanelTitle.textContent = '🦋 Endocrine System & Hormone Feedback';
      const eBadge =
        physioState.endocrineMode === 't1dm'
          ? '⚠️ TYPE 1 DIABETES · 0 INSULIN → GLUT4 LOCKED (HYPERGLYCEMIA!)'
          : physioState.endocrineMode === 'graves'
          ? '🔥 GRAVES\' HYPERTHYROID · ↑↑T3/T4 → NEGATIVE FEEDBACK ↓↓TSH'
          : physioState.endocrineMode === 'high_sugar'
          ? '🍬 POST-MEAL SPIKE · INSULIN UNLOCKING GLUT4 CHANNELS!'
          : '⚖️ NORMAL HOMEOSTASIS · MASTER HORMONE AXES';
      rightPanelBody.innerHTML = `
        ${pinFocusHtml()}
        <span class="badge">${eBadge}</span>
        <p class="inspect-summary"><strong>What you are seeing in 3D:</strong> <strong>LEFT</strong> = Full-body Endocrine Glands &amp; Negative Feedback loop; <strong>RIGHT</strong> = Magnified <strong>Pancreatic Islet</strong> sending cyan <strong>Insulin</strong> keys to open green <strong>GLUT4</strong> doors for gold <strong>Glucose</strong>!</p>
        <div class="info-box mnemonic-box">
          <h4>🎨 Step-by-Step Endocrine Guide</h4>
          <ul>
            <li><strong>Step 1 — Master Axis (Left, Blue Dots Down):</strong> <strong>Hypothalamus → Pituitary</strong> releases <strong>TSH</strong> (to butterfly Thyroid) &amp; <strong>ACTH</strong> (to Adrenal Glands).</li>
            <li><strong>Step 2 — Negative Feedback (Left, Red Loop Up):</strong> When Thyroid T3/T4 rises (try <strong>🔥 Graves'</strong>!), red feedback shuts down Pituitary TSH!</li>
            <li><strong>Step 3 — Blood Sugar &amp; Diabetes (Right):</strong> Blue <strong>β-Cells</strong> fire cyan <strong>Insulin</strong> diamonds onto the target cell receptor, sliding green <strong>GLUT4</strong> doors open so gold <strong>Glucose</strong> leaves the blood! Click <strong>⚠️ Type 1 Diabetes</strong> to watch GLUT4 lock shut!</li>
          </ul>
        </div>
      `;
      insertModuleQuickNote('endocrine');
    } else {
      rightPanelTitle.textContent = '🛡️ Immune & Lymphatic System';
      const iBadge =
        physioState.immuneMode === 'vaccine'
          ? '💉 VACCINATED · MEMORY B-CELL 5× ANTIBODY SURGE!'
          : '🦠 PRIMARY INFECTION · INNATE → ADAPTIVE DEFENSE';
      rightPanelBody.innerHTML = `
        ${pinFocusHtml()}
        <span class="badge">${iBadge}</span>
        <p class="inspect-summary"><strong>What you are seeing in 3D:</strong> <strong>LEFT</strong> = Full-body <strong>Lymphatic Vessels, Lymph Nodes, Thymus, Spleen &amp; Red Bone Marrow</strong>; <strong>RIGHT</strong> = Live microscopic immune battle!</p>
        <div class="info-box mnemonic-box">
          <h4>🎨 Step-by-Step Immune Defense</h4>
          <ul>
            <li><strong>Step 1 — Lymphatic Patrol (Left):</strong> Green <strong>Lymphatic Vessels</strong> carry pathogens to pulsing <strong>Lymph Nodes</strong> &amp; <strong>Spleen</strong>; <strong>Bone Marrow</strong> makes stem cells &amp; <strong>Thymus</strong> trains T-cells!</li>
            <li><strong>Step 2 — Innate Alert (Bottom-Right):</strong> Pink <strong>Macrophage</strong> engulfs green bacteria &amp; presents red <strong>Antigen on MHC-II</strong> to the gold <strong>CD4⁺ Helper T-Cell</strong>!</li>
            <li><strong>Step 3 — Adaptive Antibody Strike (Top-Right):</strong> Helper T-Cell fires yellow <strong>Cytokines</strong> activating the blue <strong>B-Cell</strong> to launch swarms of cyan <strong>Y-Shaped IgG Antibodies</strong> onto the pathogen!</li>
            <li><strong>Step 4 — Vaccines (Toggle Below!):</strong> Click <strong>💉 Vaccinated Response</strong> to see golden <strong>Memory B-Cells</strong> unleash an instant 5× antibody swarm!</li>
          </ul>
        </div>
      `;
      insertModuleQuickNote('immune');
    }
    return;
  }
  if (physioState.sub === 'digestive') {
    if (physioState.digestSub === 'gi_tract') {
      if (!physioState.giQuadId) physioState.giQuadId = 'rlq';
      const gq = GI_QUADRANTS.find((x) => x.id === physioState.giQuadId) || GI_QUADRANTS[1];
      rightPanelTitle.textContent = 'Eating, GI Tract & Abdominal Pain';
      rightPanelBody.innerHTML = `
        ${pinFocusHtml()}
        <span class="badge">REAL NIH CT LIVER · PANCREAS · SMALL &amp; LARGE INTESTINE</span>
        <p class="inspect-summary">Watch a meal travel live from <strong>Esophagus → Stomach Acid → Duodenum (Bile &amp; Enzymes) → Small Intestine → Portal Vein → Colon</strong>, and review acute abdominal pain localization below.</p>
        <div class="section-label">Acute Abdominal Pain Quadrant Differential</div>
        <div class="chip-grid" style="margin-bottom:6px">
          ${GI_QUADRANTS.map((x) => `<button class="chip-btn ${x.id === gq.id ? 'active' : ''}" data-giquad="${x.id}">${x.short}</button>`).join('')}
        </div>
        <div class="oiia-card" style="border-left-color:#10b981">
          <div class="oiia-title"><span>${gq.title}</span><span class="badge" style="margin:0;font-size:9px">${gq.badge}</span></div>
          <div class="oiia-grid">
            <span class="oiia-k">Organs</span><span class="oiia-v">${gq.organs}</span>
            <span class="oiia-k">Key Dx</span><span class="oiia-v"><strong>${gq.dx}</strong></span>
          </div>
        </div>
        <div class="info-box clinical-box">
          <h4>5-Stage Digestive Physiology (OSCE Essential)</h4>
          <ul>
            <li><strong>1. Mouth &amp; Esophagus (pH 6.8):</strong> Chewing + <strong>Salivary α-Amylase</strong> (starch → maltose); peristalsis passes LES.</li>
            <li><strong>2. Stomach (pH 1.5–2.0):</strong> Parietal cells make <strong>HCl &amp; Intrinsic Factor</strong> (B12!); Chief cells make <strong>Pepsinogen</strong>.</li>
            <li><strong>3. Duodenum (pH 7.5–8.0):</strong> <strong>Secretin</strong> → pancreatic HCO₃⁻; <strong>CCK</strong> → gallbladder Bile + Pancreatic Lipase/Amylase/Trypsin.</li>
            <li><strong>4. Jejunum &amp; Ileum:</strong> <strong>Iron</strong> (Duodenum) · <strong>Folate</strong> (Jejunum) · <strong>Vit B12 &amp; Bile Salts</strong> (Terminal Ileum).</li>
            <li><strong>5. Colon:</strong> Absorbs ~1.5 L water/electrolytes &amp; microbiome synthesizes <strong>Vitamin K</strong>.</li>
          </ul>
        </div>
      `;
      rightPanelBody.querySelectorAll('[data-giquad]').forEach((b) => {
        b.addEventListener('click', () => {
          physioState.giQuadId = b.dataset.giquad;
          renderPhysioGuide();
        });
      });
    } else if (physioState.digestSub === 'villus_micro') {
      rightPanelTitle.textContent = '🔬 Gut Villus & Brush-Border Absorption';
      rightPanelBody.innerHTML = `
        ${pinFocusHtml()}
        <span class="badge">${physioState.celiacAtrophy ? '⚠️ CELIAC DISEASE — VILLOUS ATROPHY (MALABSORPTION!)' : '✅ HEALTHY VILLI — ~600× ABSORPTIVE SURFACE AREA'}</span>
        <p class="inspect-summary">See how <strong>Cyan Glucose &amp; Amino Acids</strong> enter Blood Capillaries (→ Hepatic Portal Vein), while <strong>Gold Fat Chylomicrons</strong> enter the central <strong>Green Lacteal</strong> (→ Lymphatic Thoracic Duct!). Toggle <strong>Celiac Disease</strong> below!</p>
        <div class="info-box clinical-box">
          <h4>🏥 High-Yield Malabsorption Pearls</h4>
          <ul>
            <li><strong>SGLT1 Co-Transporter:</strong> Na⁺ + Glucose co-transport pulls water osmotically — exact mechanism of <strong>WHO Oral Rehydration Salts</strong>!</li>
            <li><strong>Celiac Disease:</strong> Gluten triggers T-cell attack flattening villi → bloating, steatorrhea, iron &amp; folate deficiency anemia (screen with <strong>Anti-tTG IgA</strong>).</li>
          </ul>
        </div>
      `;
    } else if (physioState.digestSub === 'liver_bile') {
      rightPanelTitle.textContent = '🟢 How the Liver & Green Bile Work';
      rightPanelBody.innerHTML = `
        ${pinFocusHtml()}
        <span class="badge">${physioState.cckMeal ? '🍔 FATTY MEAL · CCK SQUEEZING GALLBLADDER BILE!' : 'STEP-BY-STEP LIVER & BILE PHYSIOLOGY'}</span>
        <p class="inspect-summary"><strong>What you are seeing in 3D:</strong> On the <strong>LEFT</strong> is the real NIH CT Liver &amp; green Gallbladder; on the <strong>RIGHT</strong> is a magnified <strong>Hexagonal Hepatic Lobule</strong> (each liver has ~100,000 of these tiny chemical factories!).</p>
        <div class="info-box mnemonic-box">
          <h4>🎨 Color Guide — Follow the Moving Dots in 3D!</h4>
          <ul>
            <li><strong>Step 1 — Purple Dots Flowing INWARD (Outside → Center):</strong> Nutrient-rich blood from your gut (<em>Portal Vein, 75%</em>) mixes with oxygen-rich blood (<em>Red Hepatic Artery, 25%</em>) at the 6 corners and flows <strong>INWARD</strong> across liver cells (Hepatocytes).</li>
            <li><strong>Step 2 — Hepatocyte Processing (Middle):</strong> As blood passes Hepatocytes, they detoxify drugs/alcohol (<strong>CYP450</strong>), convert toxic Ammonia → <strong>Urea</strong>, store sugar as <strong>Glycogen</strong>, and build <strong>Albumin + Clotting Factors</strong>!</li>
            <li><strong>Step 3 — Blue Central Vein (Center):</strong> Clean, balanced blood exits down the <strong>Blue Central Vein → Hepatic Veins → Heart</strong>!</li>
            <li><strong>Step 4 — Green Dots Flowing OUTWARD (Center → Outside → Gallbladder!):</strong> At the exact same time, Hepatocytes make <strong>Emerald-Green Bile</strong> (Bile Salts + Bilirubin) and pump it <strong>OUTWARD</strong> into green Bile Ducts → stored in the <strong>Gallbladder</strong>! Click <strong>🍔 Fatty Meal</strong> below to see hormone <strong>CCK</strong> squeeze bile into the Duodenum to break up fats!</li>
          </ul>
        </div>
      `;
    } else {
      if (!physioState.diuretic) physioState.diuretic = 'loop';
      const diuretics = {
        loop: {
          name: 'Loop Diuretic (Furosemide)',
          site: 'Thick Ascending Limb (Loop of Henle)',
          target: 'Blocks Na⁺/K⁺/2Cl⁻ (NKCC2) cotransporter',
          effects: '↓↓ K⁺ (Hypokalemia), ↓ Ca²⁺ ("Loops Lose Calcium!"), Metabolic Alkalosis, Ototoxicity',
          use: 'Acute pulmonary edema, Heart Failure fluid overload, cirrhosis ascites.',
        },
        thiazide: {
          name: 'Thiazide (Bendroflumethiazide / HCTZ)',
          site: 'Early Distal Convoluted Tubule (DCT)',
          target: 'Blocks Na⁺/Cl⁻ (NCC) cotransporter',
          effects: '↓ K⁺, ↓ Na⁺, ↑ Ca²⁺ (saves Ca²⁺ — prevents kidney stones!), ↑ Uric acid (gout), ↑ Glucose',
          use: 'Hypertension, recurrent calcium nephrolithiasis, nephrogenic DI.',
        },
        ksparing: {
          name: 'K⁺-Sparing (Spironolactone / Amiloride)',
          site: 'Cortical Collecting Duct (Principal Cells)',
          target: 'Aldosterone receptor antagonist (or ENaC blocker)',
          effects: '↑ K⁺ (Hyperkalemia — watch ACEi combo!), Metabolic Acidosis; Gynecomastia (Spironolactone)',
          use: 'Heart Failure with reduced EF (mortality benefit!), Conn syndrome, cirrhotic ascites.',
        },
        sglt2: {
          name: 'SGLT2 Inhibitor (Empagliflozin / Dapagliflozin)',
          site: 'Proximal Convoluted Tubule (PCT)',
          target: 'Blocks SGLT2 Na⁺-Glucose reabsorption',
          effects: 'Glucosuria + osmotic diuresis; watch Euglycemic DKA & genital mycotic infections!',
          use: 'Type 2 Diabetes, HFrEF/HFpEF Heart Failure & CKD renal protection.',
        },
      };
      const dr = diuretics[physioState.diuretic] || diuretics.loop;
      rightPanelTitle.textContent = 'Kidney, Nephron & Diuretic Pharmacology';
      rightPanelBody.innerHTML = `
        ${pinFocusHtml()}
        <span class="badge">${physioState.renalMode === 'adh_dehydrated' ? 'DEHYDRATED · HIGH ADH (AQUAPORIN-2 OPEN)' : physioState.renalMode === 'voiding' ? 'VOIDING · DETRUSOR S2–S4 CONTRACTION' : 'REAL NIH KIDNEYS · NEPHRON & PHARMACOLOGY'}</span>
        <p class="inspect-summary"><strong>LEFT:</strong> Real NIH CT Kidneys, Ureters &amp; Bladder. <strong>RIGHT:</strong> Magnified <strong>Nephron</strong> (~1 million/kidney) — click a diuretic class below to map its exact tubular site &amp; electrolyte shifts!</p>
        <div class="section-label">Nephron Diuretic Pharmacology Map</div>
        <div class="chip-grid" style="margin-bottom:6px">
          <button class="chip-btn ${physioState.diuretic === 'loop' ? 'active' : ''}" data-diur="loop">Loop</button>
          <button class="chip-btn ${physioState.diuretic === 'thiazide' ? 'active' : ''}" data-diur="thiazide">Thiazide</button>
          <button class="chip-btn ${physioState.diuretic === 'ksparing' ? 'active' : ''}" data-diur="ksparing">K⁺-Sparing</button>
          <button class="chip-btn ${physioState.diuretic === 'sglt2' ? 'active' : ''}" data-diur="sglt2">SGLT2i</button>
        </div>
        <div class="oiia-card" style="border-left-color:#0ea5e9">
          <div class="oiia-title"><span>${dr.name}</span></div>
          <div class="oiia-grid">
            <span class="oiia-k">Site</span><span class="oiia-v"><strong>${dr.site}</strong></span>
            <span class="oiia-k">Target</span><span class="oiia-v">${dr.target}</span>
            <span class="oiia-k">Effects</span><span class="oiia-v">${dr.effects}</span>
            <span class="oiia-k">Clinical</span><span class="oiia-v">${dr.use}</span>
          </div>
          <div class="mini-quiz-box" data-oiia-ans="1" data-oiia-exp="Furosemide inhibits the Na⁺/K⁺/2Cl⁻ (NKCC2) cotransporter in the Thick Ascending Limb of the Loop of Henle, causing potent diuresis and calcium loss.">
            <div class="mini-quiz-q">Quick Recall: Where does Furosemide act along the nephron to block the NKCC2 transporter?</div>
            <div class="mini-quiz-opts">
              <button class="mini-quiz-opt" data-mqidx="0">A. Proximal Convoluted Tubule (PCT)</button>
              <button class="mini-quiz-opt" data-mqidx="1">B. Thick Ascending Limb of Loop of Henle</button>
              <button class="mini-quiz-opt" data-mqidx="2">C. Distal Convoluted Tubule (DCT)</button>
            </div>
            <div class="mini-quiz-fb" style="font-size:11px;margin-top:5px;line-height:1.4;display:none;"></div>
          </div>
        </div>
        <div class="info-box mnemonic-box">
          <h4>4 Steps — How Blood Becomes Urine</h4>
          <ul>
            <li><strong>1. Glomerular Filtration:</strong> ~180 L/day filtered into Bowman's Capsule (keeps RBCs &amp; proteins in blood).</li>
            <li><strong>2. PCT &amp; Loop of Henle:</strong> PCT rescues <strong>100% of Glucose &amp; Amino Acids</strong>; Loop creates a hypertonic medulla.</li>
            <li><strong>3. Collecting Duct + ADH:</strong> Click <strong>Dehydrated (High ADH)</strong> below to open <strong>Aquaporin-2</strong> channels and conserve H₂O.</li>
            <li><strong>4. Ureters → Bladder:</strong> Click <strong>Void Bladder</strong> to trigger Parasympathetic <strong>S2–S4 Detrusor contraction</strong>.</li>
          </ul>
        </div>
      `;
      rightPanelBody.querySelectorAll('[data-diur]').forEach((b) => {
        b.addEventListener('click', () => {
          physioState.diuretic = b.dataset.diur;
          renderPhysioGuide();
        });
      });
      bindOiiaQuiz(rightPanelBody);
    }
    insertModuleQuickNote(physioState.digestSub);
    return;
  }
  if (physioState.sub === 'muscle') {
    const reg = physioState.region;
    const isAnkle = reg === 'ankle';
    const isArm = reg === 'arm';
    const isKnee = reg === 'knee';
    const isBreath = reg === 'breathing';
    const isJaw = reg === 'jaw';
    const isHip = reg === 'hip';
    const allowedOiia = isJaw
      ? ['masseter', 'temporalis', 'lateral_pterygoid']
      : isHip
      ? ['iliopsoas', 'gluteus_medius', 'gluteus_maximus']
      : isAnkle
      ? ['gastroc_soleus', 'plantar_fascia', 'tibialis_anterior']
      : isArm
      ? ['biceps_brachii', 'triceps_brachii']
      : isKnee
      ? ['quadriceps', 'hamstrings']
      : ['diaphragm'];
    const defaultOiia = allowedOiia.includes(physioState.muscleOiiaKey) ? physioState.muscleOiiaKey : allowedOiia[0];
    if (!physioState.achillesLayer) physioState.achillesLayer = 'all';
    const isRupt = Boolean(physioState.achillesRupture);
    rightPanelTitle.textContent = isAnkle
      ? 'Ankle Gait, Achilles & Windlass'
      : isArm
      ? 'Arm & Elbow Biomechanics (Class 3)'
      : isKnee
      ? 'Knee Joint & Patella Tracking'
      : isJaw
      ? 'Jaw & TMJ Mastication (CN V3)'
      : isHip
      ? 'Hip Flexion & Pelvic Stability'
      : 'Thoracic Diaphragm & Breathing';
    const meterHtml = isAnkle
      ? `<div class="load-meter-wrap">
           <div class="load-meter-row"><span>ACHILLES TENDON LOAD</span><span id="achLoadVal">${isRupt ? '0% (RUPTURED)' : '45%'}</span></div>
           <div class="load-bar-track"><div class="load-bar-fill" id="achLoadBar" style="width:${isRupt ? 0 : 45}%"></div></div>
           <div class="load-meter-row"><span>PLANTAR FASCIA (WINDLASS)</span><span id="windLoadVal">${isRupt ? '4%' : '15%'}</span></div>
           <div class="load-bar-track" style="margin-bottom:0"><div class="load-bar-fill windlass" id="windLoadBar" style="width:${isRupt ? 4 : 15}%"></div></div>
         </div>
         <div class="gait-curve-wrap">
           <div class="gait-curve-head">
             <span>LIVE GAIT KINEMATICS CURVE</span>
             <span style="color:#38bdf8">Ankle°</span><span style="color:#f87171">Achilles</span><span style="color:#fbbf24">Windlass</span>
           </div>
           <canvas id="gaitCurveCanvas" width="292" height="78" style="width:100%;height:auto;display:block;border-radius:6px;"></canvas>
         </div>
         <div class="section-label" style="margin-top:4px">Tissue Layer Cutaway &amp; Clinical Test</div>
         <div class="chip-grid" style="margin-bottom:6px">
           <button class="chip-btn ${physioState.achillesLayer === 'all' ? 'active' : ''}" data-achlay="all">All Layers</button>
           <button class="chip-btn ${physioState.achillesLayer === 'deep' ? 'active' : ''}" data-achlay="deep">Deep Soleus &amp; Tendon</button>
           <button class="chip-btn ${physioState.achillesLayer === 'skeleton' ? 'active' : ''}" data-achlay="skeleton">Skeleton Only</button>
           <button class="chip-btn ${isRupt ? 'danger-active' : ''}" id="achRuptureBtn">${isRupt ? '✓ Restore Intact Tendon' : '⚠️ Achilles Rupture (+Thompson)'}</button>
         </div>
         ${isRupt ? `<div class="info-box warn-box" style="margin-bottom:6px;padding:7px 9px;"><h4>🚨 Positive Thompson Test (Achilles Rupture)</h4><p style="font-size:11.3px;line-height:1.42">Complete tear in the <strong>4–6 cm hypovascular watershed zone</strong> above the calcaneus: squeezing the calf fails to plantarflex the foot! Manage with urgent ortho referral, equinus boot/functional rehab or surgical repair.</p></div>` : ''}
         <div class="chip-grid" style="margin-bottom:4px">
           <button class="chip-btn ${defaultOiia === 'gastroc_soleus' ? 'active' : ''}" data-moiia="gastroc_soleus">Calf &amp; Achilles</button>
           <button class="chip-btn ${defaultOiia === 'plantar_fascia' ? 'active' : ''}" data-moiia="plantar_fascia">Plantar Fascia</button>
           <button class="chip-btn ${defaultOiia === 'tibialis_anterior' ? 'active' : ''}" data-moiia="tibialis_anterior">Tibialis Ant.</button>
         </div>`
      : isJaw
      ? `<div class="load-meter-wrap">
           <div class="load-meter-row"><span>BITE CLOSURE (MASSETER/TEMP)</span><span id="agLoadVal">70%</span></div>
           <div class="load-bar-track"><div class="load-bar-fill" id="agLoadBar" style="width:70%"></div></div>
           <div class="load-meter-row"><span>JAW OPENING (LAT. PTERYGOID)</span><span id="antLoadVal">30%</span></div>
           <div class="load-bar-track" style="margin-bottom:0"><div class="load-bar-fill windlass" id="antLoadBar" style="width:30%"></div></div>
         </div>
         <div class="chip-grid" style="margin-bottom:4px">
           <button class="chip-btn ${defaultOiia === 'masseter' ? 'active' : ''}" data-moiia="masseter">Masseter</button>
           <button class="chip-btn ${defaultOiia === 'temporalis' ? 'active' : ''}" data-moiia="temporalis">Temporalis</button>
           <button class="chip-btn ${defaultOiia === 'lateral_pterygoid' ? 'active' : ''}" data-moiia="lateral_pterygoid">Lat. Pterygoid</button>
         </div>`
      : isHip
      ? `<div class="load-meter-wrap">
           <div class="load-meter-row"><span>HIP FLEXION (ILIOPSOAS)</span><span id="agLoadVal">50%</span></div>
           <div class="load-bar-track"><div class="load-bar-fill" id="agLoadBar" style="width:50%"></div></div>
           <div class="load-meter-row"><span>HIP EXTENSION (GLUTEUS MAX)</span><span id="antLoadVal">50%</span></div>
           <div class="load-bar-track" style="margin-bottom:0"><div class="load-bar-fill windlass" id="antLoadBar" style="width:50%"></div></div>
         </div>
         <div class="chip-grid" style="margin-bottom:4px">
           <button class="chip-btn ${defaultOiia === 'iliopsoas' ? 'active' : ''}" data-moiia="iliopsoas">Iliopsoas</button>
           <button class="chip-btn ${defaultOiia === 'gluteus_medius' ? 'active' : ''}" data-moiia="gluteus_medius">Gluteus Medius</button>
           <button class="chip-btn ${defaultOiia === 'gluteus_maximus' ? 'active' : ''}" data-moiia="gluteus_maximus">Gluteus Maximus</button>
         </div>`
      : isArm
      ? `<div class="load-meter-wrap">
           <div class="load-meter-row"><span>BICEPS FLEXION LOAD</span><span id="agLoadVal">50%</span></div>
           <div class="load-bar-track"><div class="load-bar-fill" id="agLoadBar" style="width:50%"></div></div>
           <div class="load-meter-row"><span>TRICEPS ANTAGONIST</span><span id="antLoadVal">50%</span></div>
           <div class="load-bar-track" style="margin-bottom:0"><div class="load-bar-fill windlass" id="antLoadBar" style="width:50%"></div></div>
         </div>
         <div class="chip-grid" style="margin-bottom:4px">
           <button class="chip-btn ${defaultOiia === 'biceps_brachii' ? 'active' : ''}" data-moiia="biceps_brachii">Biceps Brachii</button>
           <button class="chip-btn ${defaultOiia === 'triceps_brachii' ? 'active' : ''}" data-moiia="triceps_brachii">Triceps Brachii</button>
         </div>`
      : isKnee
      ? `<div class="load-meter-wrap">
           <div class="load-meter-row"><span>QUADRICEPS EXTENSION</span><span id="agLoadVal">50%</span></div>
           <div class="load-bar-track"><div class="load-bar-fill" id="agLoadBar" style="width:50%"></div></div>
           <div class="load-meter-row"><span>HAMSTRING FLEXION</span><span id="antLoadVal">50%</span></div>
           <div class="load-bar-track" style="margin-bottom:0"><div class="load-bar-fill windlass" id="antLoadBar" style="width:50%"></div></div>
         </div>
         <div class="chip-grid" style="margin-bottom:4px">
           <button class="chip-btn ${defaultOiia === 'quadriceps' ? 'active' : ''}" data-moiia="quadriceps">Quadriceps</button>
           <button class="chip-btn ${defaultOiia === 'hamstrings' ? 'active' : ''}" data-moiia="hamstrings">Hamstrings</button>
         </div>`
      : `<div class="load-meter-wrap">
           <div class="load-meter-row"><span>DIAPHRAGM INSPIRATION</span><span id="agLoadVal">50%</span></div>
           <div class="load-bar-track"><div class="load-bar-fill" id="agLoadBar" style="width:50%"></div></div>
           <div class="load-meter-row"><span>TIDAL LUNG EXPANSION</span><span id="antLoadVal">50%</span></div>
           <div class="load-bar-track" style="margin-bottom:0"><div class="load-bar-fill windlass" id="antLoadBar" style="width:50%"></div></div>
         </div>`;

    rightPanelBody.innerHTML = `
      ${pinFocusHtml()}
      <span class="badge">${
        isAnkle
          ? '5-PHASE GAIT · CLASS 2 LEVER · WINDLASS'
          : isJaw
          ? 'CN V3 MANDIBULAR · TMJ HINGE & GLIDE'
          : isHip
          ? 'BALL-AND-SOCKET · TRENDELENBURG SIGN'
          : isBreath
          ? 'BOYLE’S LAW · REAL NIH LUNGS & RIBCAGE'
          : 'REAL Z-ANATOMY BONES & DYNAMIC MUSCLES'
      }</span>
      <p class="inspect-summary">${
        isAnkle
          ? 'Step through the <strong>5-Phase Gait Cycle</strong> or trigger <strong>32° Heel-Raise</strong> below to watch the <strong>Gastrocnemius/Soleus</strong> bulge, <strong>Achilles Tendon</strong> load surge, and <strong>Plantar Fascia</strong> glow under Windlass arch tension.'
          : isJaw
          ? 'Watch the real Z-Anatomy <strong>Mandible</strong> hinge at the glowing <strong>TMJ Articular Disc</strong>: amber <strong>Lateral Pterygoid</strong> pulls the condyle forward to OPEN, while <strong>Masseter</strong> &amp; fan-shaped <strong>Temporalis</strong> bulge to clamp the jaw shut.'
          : isHip
          ? 'Watch the real Z-Anatomy <strong>Femur</strong> flex 0°→105° in the acetabulum as <strong>Psoas Major &amp; Iliacus</strong> shorten and bulge, opposed by <strong>Gluteus Maximus</strong>, while <strong>Gluteus Medius</strong> stabilizes the pelvis.'
          : isBreath
          ? 'Watch the <strong>Thoracic Diaphragm</strong> flatten downward while the real Z-Anatomy ribcage lifts outward and real NIH CT lungs inflate via Boyle’s Law.'
          : 'Switch between <strong>Arm</strong>, <strong>Knee</strong>, <strong>Ankle Gait</strong>, <strong>Jaw/TMJ</strong>, <strong>Hip</strong>, and <strong>Breathing</strong> below. Every bone, tendon, and muscle belly animates live in 3D.'
      }</p>
      ${meterHtml}
      ${renderOiiaPocketCard(defaultOiia)}
      <div class="info-box">
        <h4>Key Biomechanical Levers</h4>
        <ul>
          <li><strong>Jaw / TMJ (CN V3):</strong> Masseter &amp; Temporalis elevate; <em>Lateral Pterygoid is the ONLY opener!</em></li>
          <li><strong>Hip Joint:</strong> Iliopsoas flexes (L1–L3); Gluteus Medius prevents Trendelenburg pelvic drop (Sup. Gluteal n.).</li>
          <li><strong>Arm/Elbow (Class 3):</strong> Biceps flexes &amp; supinates; Triceps extends.</li>
          <li><strong>Leg/Knee &amp; Ankle (Class 2):</strong> Quads extend via Patella; Achilles + Windlass fascia power push-off.</li>
        </ul>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-moiia]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.muscleOiiaKey = b.dataset.moiia;
        renderPhysioGuide();
      });
    });
    rightPanelBody.querySelectorAll('[data-achlay]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.achillesLayer = b.dataset.achlay;
        engine.muscleMod.setParams({ achillesLayer: physioState.achillesLayer });
        renderPhysioGuide();
      });
    });
    const ruptBtn = document.getElementById('achRuptureBtn');
    if (ruptBtn) {
      ruptBtn.addEventListener('click', () => {
        physioState.achillesRupture = !physioState.achillesRupture;
        engine.muscleMod.setParams({ achillesRupture: physioState.achillesRupture });
        renderPhysioGuide();
      });
    }
    bindOiiaQuiz(rightPanelBody);
  } else if (physioState.chemSub === 'gas_exchange') {
    if (!physioState.abgId) physioState.abgId = 'dka';
    const abg = ABG_CASES.find((x) => x.id === physioState.abgId) || ABG_CASES[0];
    rightPanelTitle.textContent = 'Alveolar Gas Exchange & ABG Lab';
    rightPanelBody.innerHTML = `
      <span class="badge">RESPIRATORY BIOCHEMISTRY · ACID–BASE ABG</span>
      <p class="inspect-summary">Cyan <strong>O₂</strong> diffuses into RBCs while amber <strong>CO₂</strong> diffuses into the alveolus. Switch clinical ABG cases below to master acid–base interpretation.</p>
      <div class="section-label">Hospital ABG Acid–Base Interpreter</div>
      <div class="chip-grid" style="margin-bottom:6px">
        ${ABG_CASES.map((x) => `<button class="chip-btn ${x.id === abg.id ? 'active' : ''}" data-abgid="${x.id}">${x.short}</button>`).join('')}
      </div>
      <div class="oiia-card" style="border-left-color:#0284c7">
        <div class="oiia-title"><span>${abg.title}</span></div>
        <div class="abg-grid">
          <div class="abg-cell"><span>pH</span><strong>${abg.ph}</strong></div>
          <div class="abg-cell"><span>PaCO₂</span><strong>${abg.paco2}</strong></div>
          <div class="abg-cell"><span>HCO₃⁻</span><strong>${abg.hco3}</strong></div>
          <div class="abg-cell"><span>PaO₂</span><strong>${abg.pao2}</strong></div>
        </div>
        <div style="font-size:11.3px;line-height:1.45;margin-top:6px;"><strong>Diagnosis:</strong> ${abg.dx}</div>
        <div style="font-size:11.1px;line-height:1.45;margin-top:4px;color:var(--text-muted);">${abg.note}</div>
      </div>
      <div class="info-box clinical-box">
        <h4>Core Respiratory Equations</h4>
        <p style="font-family:var(--font-mono);font-size:11.5px;">Hb + 4 O₂ ⇌ Hb(O₂)₄<br/>CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻</p>
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-abgid]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.abgId = b.dataset.abgid;
        renderPhysioGuide();
      });
    });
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
  insertModuleQuickNote(
    physioState.sub === 'muscle'
      ? physioState.region === 'ankle'
        ? 'ankle_gait'
        : physioState.region === 'jaw'
        ? 'jaw_tmj'
        : physioState.region === 'hip'
        ? 'hip_flexion'
        : 'muscle'
      : physioState.chemSub
  );
}

// =========================================================================
// BOTTOM INTERACTIVE DOCK
// =========================================================================
function renderBottomDock() {
  if (currentMode === 'male_urology') {
    bottomDock.classList.add('hidden');
    return;
  }
  if (currentMode === 'atlas') {
    if (!sliceViewActive) {
      bottomDock.classList.add('hidden');
      return;
    }
    bottomDock.classList.remove('hidden');
    const ax = sliceActiveAxis;
    const pos = engine.atlasMod.state.slicePos[ax];
    const bounds = { axial: [-0.85, 0.92], sagittal: [-0.3, 0.3], coronal: [-0.22, 0.22] };
    const [min, max] = bounds[ax];
    const levelInfo =
      ax === 'axial'
        ? engine.atlasMod.getAxialAnatomicalLevel(pos)
        : ax === 'sagittal'
        ? { heightCm: Math.round(pos * 100), level: pos > 0.02 ? 'Left Paramedian Plane' : pos < -0.02 ? 'Right Paramedian Plane' : 'Mid-Sagittal Plane (Midline)' }
        : { heightCm: Math.round(pos * 100), level: pos > 0.02 ? 'Anterior Coronal Plane' : pos < -0.02 ? 'Posterior Coronal Plane' : 'Mid-Coronal Plane' };
    const unitLabel = ax === 'axial' ? `${levelInfo.heightCm} cm from floor` : `${levelInfo.heightCm >= 0 ? '+' : ''}${levelInfo.heightCm} cm`;

    const sysQ = [
      ['cardiovascular', 'Heart'],
      ['respiratory', 'Lungs'],
      ['digestive', 'GI/Liver'],
      ['urinary', 'Kidneys'],
      ['skeletal', 'Bones'],
    ];
    bottomDock.innerHTML = `
      <div class="dock-row">
        <button class="chip-btn ${ax === 'axial' ? 'active' : ''}" data-sax="axial">Axial</button>
        <button class="chip-btn ${ax === 'sagittal' ? 'active' : ''}" data-sax="sagittal">Sagittal</button>
        <button class="chip-btn ${ax === 'coronal' ? 'active' : ''}" data-sax="coronal">Coronal</button>
        <button class="chip-btn ${engine.atlasMod.state.ctContrast ? 'active' : ''}" id="sliceCtBtn">CT Contrast</button>
        <span class="dock-cat-label" style="margin-left:5px">Layers</span>
        ${sysQ.map(([sid, lbl]) => {
          const on = engine.atlasMod.state.systemMode[sid] !== 'hidden' && engine.atlasMod.state.systemVisible[sid] !== false;
          return `<button class="chip-btn ${on ? 'active' : ''}" data-slsys="${sid}">${lbl}</button>`;
        }).join('')}
      </div>
      <div class="dock-row">
        <div class="slider-row" style="min-width:170px;margin-top:0;">
          <button class="chip-btn" id="sliceMinusBtn">−</button>
          <input type="range" id="proSliceSlider" min="${min}" max="${max}" step="0.01" value="${pos}" />
          <button class="chip-btn" id="slicePlusBtn">+</button>
        </div>
        <span class="telemetry-pill" title="Use keyboard ↑ / ↓ arrow keys to step">${unitLabel} · ${levelInfo.level}</span>
      </div>
    `;

    bottomDock.querySelectorAll('[data-slsys]').forEach((b) => {
      b.addEventListener('click', () => {
        const sid = b.dataset.slsys;
        const curOn = engine.atlasMod.state.systemMode[sid] !== 'hidden' && engine.atlasMod.state.systemVisible[sid] !== false;
        engine.atlasMod.setSystemMode(sid, curOn ? 'hidden' : 'solid');
        renderSystemList();
        renderBottomDock();
        radiologyViewer.render(sliceActiveAxis, engine.atlasMod.state.slicePos[sliceActiveAxis], engine.selectedOrganId);
      });
    });

    bottomDock.querySelectorAll('[data-sax]').forEach((b) => {
      b.addEventListener('click', () => {
        sliceActiveAxis = b.dataset.sax;
        ['axial', 'sagittal', 'coronal'].forEach((k) => {
          engine.atlasMod.setSlice(k, k === sliceActiveAxis, engine.atlasMod.state.slicePos[k]);
        });
        syncSliceCheckboxes();
        renderBottomDock();
        radiologyViewer.render(sliceActiveAxis, engine.atlasMod.state.slicePos[sliceActiveAxis], engine.selectedOrganId);
      });
    });
    document.getElementById('sliceCtBtn').addEventListener('click', () => {
      engine.atlasMod.setCtContrast(!engine.atlasMod.state.ctContrast);
      renderBottomDock();
    });
    document.getElementById('proSliceSlider').addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      engine.atlasMod.setSlice(sliceActiveAxis, true, val);
      syncSliceCheckboxes();
      radiologyViewer.render(sliceActiveAxis, val, engine.selectedOrganId);
      const pill = bottomDock.querySelector('.telemetry-pill');
      if (pill) {
        const li = sliceActiveAxis === 'axial'
          ? engine.atlasMod.getAxialAnatomicalLevel(val)
          : sliceActiveAxis === 'sagittal'
          ? { heightCm: Math.round(val * 100), level: val > 0.02 ? 'Left Paramedian Plane' : val < -0.02 ? 'Right Paramedian Plane' : 'Mid-Sagittal Plane (Midline)' }
          : { heightCm: Math.round(val * 100), level: val > 0.02 ? 'Anterior Coronal Plane' : val < -0.02 ? 'Posterior Coronal Plane' : 'Mid-Coronal Plane' };
        const ul = sliceActiveAxis === 'axial' ? `${li.heightCm} cm from floor` : `${li.heightCm >= 0 ? '+' : ''}${li.heightCm} cm`;
        pill.textContent = `${ul} · ${li.level}`;
      }
    });
    document.getElementById('sliceMinusBtn').addEventListener('click', () => stepActiveSlice(-0.02));
    document.getElementById('slicePlusBtn').addEventListener('click', () => stepActiveSlice(0.02));
    return;
  }

  if (currentMode === 'quiz') {
    bottomDock.classList.add('hidden');
    return;
  }
  bottomDock.classList.remove('hidden');

  if (currentMode === 'skeleton') {
    bottomDock.innerHTML = `
      <div class="dock-row">
        <button class="chip-btn ${boneState.subMode === 'full_skeleton' ? 'active' : ''}" data-bs="full_skeleton">Full (206)</button>
        <button class="chip-btn ${boneState.subMode === 'skull_bones' ? 'active' : ''}" data-bs="skull_bones">Skull (22)</button>
        <button class="chip-btn ${boneState.subMode === 'spine_pelvis' ? 'active' : ''}" data-bs="spine_pelvis">Spine &amp; Pelvis</button>
        <button class="chip-btn ${boneState.subMode === 'ribcage_shoulder' ? 'active' : ''}" data-bs="ribcage_shoulder">Ribcage</button>
        <button class="chip-btn ${boneState.subMode === 'hand_bones' ? 'active' : ''}" data-bs="hand_bones">Hand (27)</button>
        <button class="chip-btn ${boneState.subMode === 'foot_bones' ? 'active' : ''}" data-bs="foot_bones">Foot (26)</button>
        <button class="chip-btn ${boneState.subMode === 'long_bone' ? 'active' : ''}" data-bs="long_bone">Femur Cut</button>
        <button class="chip-btn ${boneState.subMode === 'osteon' ? 'active' : ''}" data-bs="osteon">Osteon</button>
      </div>
      ${
        boneState.subMode === 'full_skeleton'
          ? `<div class="dock-row">
              <span class="dock-cat-label">View</span>
              <button class="chip-btn ${boneState.view === 'anterior' ? 'active' : ''}" data-bv="anterior">Anterior</button>
              <button class="chip-btn ${boneState.view === 'lateral' ? 'active' : ''}" data-bv="lateral">Lateral</button>
              <button class="chip-btn ${boneState.view === 'posterior' ? 'active' : ''}" data-bv="posterior">Posterior</button>
              <button class="chip-btn ${boneState.showOutline ? 'active' : ''}" id="boneOutlineBtn">Body Outline</button>
            </div>`
          : boneState.subMode === 'long_bone'
          ? `<div class="dock-row"><button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="femurCutBtn">${boneState.cutaway ? 'Show Intact Femur' : 'Coronal Marrow Cutaway'}</button></div>`
          : ''
      }
    `;
    bottomDock.querySelectorAll('[data-bs]').forEach((b) => {
      b.addEventListener('click', () => {
        boneState.subMode = b.dataset.bs;
        boneState.view = 'anterior';
        activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
        engine.boneMod.setParams({ subMode: boneState.subMode, cutaway: boneState.cutaway });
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
    const femCutBtn = document.getElementById('femurCutBtn');
    if (femCutBtn) {
      femCutBtn.addEventListener('click', () => {
        boneState.cutaway = !boneState.cutaway;
        engine.boneMod.setParams({ cutaway: boneState.cutaway });
        renderBottomDock();
      });
    }
  } else if (currentMode === 'nervous') {
    bottomDock.innerHTML = `
      <div class="dock-row">
        <button class="chip-btn ${nervousState.subMode === 'brain_3d' ? 'active' : ''}" data-ns="brain_3d">3D Brain (141)</button>
        <button class="chip-btn ${nervousState.subMode === 'cns_pns' ? 'active' : ''}" data-ns="cns_pns">Full CNS &amp; PNS</button>
        <button class="chip-btn ${nervousState.subMode === 'neuron_synapse' ? 'active' : ''}" data-ns="neuron_synapse">Neuron &amp; Synapse</button>
        ${
          nervousState.subMode === 'brain_3d'
            ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="glassCortexBtn">${nervousState.glassCortex ? 'Solid Cortex' : 'Glass Cortex (Deep Limbic)'}</button>`
            : nervousState.subMode === 'neuron_synapse'
            ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="demyelinBtn">${nervousState.demyelinated ? 'Restore Healthy Myelin' : 'Simulate MS Demyelination'}</button><span class="telemetry-pill" id="teleNervous">${nervousState.demyelinated ? '12 m/s (MS)' : '120 m/s (Saltatory)'}</span>`
            : `<button class="chip-btn ${nervousState.playing ? 'active' : ''}" id="cnsPlayBtn">${nervousState.playing ? 'Pause Impulses' : 'Play Impulses'}</button><span class="telemetry-pill">Gold: Motor · Cyan: Sensory</span>`
        }
      </div>
    `;
    bottomDock.querySelectorAll('[data-ns]').forEach((b) => {
      b.addEventListener('click', () => {
        nervousState.subMode = b.dataset.ns;
        activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
        engine.nervousMod.setParams({
          subMode: nervousState.subMode,
          glassCortex: nervousState.glassCortex,
          demyelinated: nervousState.demyelinated,
          playing: nervousState.playing,
        });
        const cam = engine.nervousMod.getCameraForSubMode(nervousState.subMode);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        renderNervousGuide();
        renderBottomDock();
      });
    });
    const gcBtn = document.getElementById('glassCortexBtn');
    if (gcBtn) {
      gcBtn.addEventListener('click', () => {
        nervousState.glassCortex = !nervousState.glassCortex;
        engine.nervousMod.setParams({ glassCortex: nervousState.glassCortex });
        renderNervousGuide();
        renderBottomDock();
      });
    }
    const dmBtn = document.getElementById('demyelinBtn');
    if (dmBtn) {
      dmBtn.addEventListener('click', () => {
        nervousState.demyelinated = !nervousState.demyelinated;
        engine.nervousMod.setParams({ demyelinated: nervousState.demyelinated });
        renderNervousGuide();
        renderBottomDock();
      });
    }
    const cpBtn = document.getElementById('cnsPlayBtn');
    if (cpBtn) {
      cpBtn.addEventListener('click', () => {
        nervousState.playing = !nervousState.playing;
        engine.nervousMod.setParams({ playing: nervousState.playing });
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
        <button class="chip-btn" id="backToMaleUrologyBtn" title="Return to 8-Lab Male Reproductive &amp; Urology Atlas">← 8-Lab Male Urology</button>
        ${methods.map(([id, lbl]) => `<button class="chip-btn ${surgicalState.method === id ? 'active' : ''}" data-sm="${id}">${lbl}</button>`).join('')}
        <button class="chip-btn ${surgicalState.videoOpen ? 'active' : ''}" id="dockVidBtn">${surgicalState.videoOpen ? '✕ Hide Video' : '🎬 Watch Video'}</button>
      </div>
      <div class="chip-grid">
        <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="playWalkBtn">${surgicalState.walkthroughPlaying ? '⏸ Stop Walkthrough' : '▶ Play 3D Steps'}</button>
        ${stages.map(([st, lbl]) => `<button class="chip-btn ${surgicalState.stage === st ? 'active' : ''}" data-st="${st}">${lbl}</button>`).join('')}
      </div>
    `;
    const backUroBtn = document.getElementById('backToMaleUrologyBtn');
    if (backUroBtn) backUroBtn.addEventListener('click', () => openMaleUrology('methods'));
    bottomDock.querySelectorAll('[data-sm]').forEach((b) => {
      b.addEventListener('click', () => {
        surgicalState.method = b.dataset.sm;
        surgicalState.walkthroughPlaying = false;
        surgicalState.stage = surgicalState.method === 'stapler_zsr' ? 2 : 0;
        activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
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
    const activeEntGroup =
      ['female_repro', 'embryology', 'spermatogenesis', 'male_repro'].includes(skinHandState.subMode) ? 'repro'
      : ['eye_3d', 'ear_3d', 'nose_mouth_3d'].includes(skinHandState.subMode) ? 'ent'
      : 'skin_limbs';
    bottomDock.innerHTML = `
      <div class="dock-row dock-group-tabs">
        <button class="chip-btn dock-group-btn ${activeEntGroup === 'repro' ? 'active' : ''}" data-shgroup="repro">Repro</button>
        <button class="chip-btn dock-group-btn ${activeEntGroup === 'ent' ? 'active' : ''}" data-shgroup="ent">ENT &amp; Eye</button>
        <button class="chip-btn dock-group-btn ${activeEntGroup === 'skin_limbs' ? 'active' : ''}" data-shgroup="skin_limbs">Skin / Limbs</button>
      </div>
      <div class="dock-row">
        ${
          activeEntGroup === 'repro'
            ? `<button class="chip-btn ${skinHandState.subMode === 'female_repro' ? 'active' : ''}" data-sh="female_repro">Female</button>
               <button class="chip-btn ${skinHandState.subMode === 'embryology' ? 'active' : ''}" data-sh="embryology">Pregnancy 0–40w</button>
               <button class="chip-btn ${skinHandState.subMode === 'spermatogenesis' ? 'active' : ''}" data-sh="spermatogenesis">Spermatogenesis</button>
               <button class="chip-btn ${skinHandState.subMode === 'male_repro' ? 'active' : ''}" data-sh="male_repro">Male</button>`
            : activeEntGroup === 'ent'
            ? `<button class="chip-btn ${skinHandState.subMode === 'eye_3d' ? 'active' : ''}" data-sh="eye_3d">Eye &amp; Gaze</button>
               <button class="chip-btn ${skinHandState.subMode === 'ear_3d' ? 'active' : ''}" data-sh="ear_3d">Ear</button>
               <button class="chip-btn ${skinHandState.subMode === 'nose_mouth_3d' ? 'active' : ''}" data-sh="nose_mouth_3d">Nose &amp; Mouth</button>`
            : `<button class="chip-btn ${skinHandState.subMode === 'skin_histology' ? 'active' : ''}" data-sh="skin_histology">Skin</button>
               <button class="chip-btn ${skinHandState.subMode === 'nail_3d' ? 'active' : ''}" data-sh="nail_3d">Nails</button>
               <button class="chip-btn ${skinHandState.subMode === 'hair_3d' ? 'active' : ''}" data-sh="hair_3d">Hair</button>
               <button class="chip-btn ${skinHandState.subMode === 'hand_wrist' ? 'active' : ''}" data-sh="hand_wrist">Hand</button>
               <button class="chip-btn ${skinHandState.subMode === 'leg_knee' ? 'active' : ''}" data-sh="leg_knee">Leg &amp; Foot</button>`
        }
      </div>
      ${
        skinHandState.subMode === 'eye_3d'
          ? `<div class="dock-row">
               <button class="chip-btn ${skinHandState.eyeMode === 'gaze' ? 'active' : ''}" data-eyemode="gaze">6-Muscle Gaze</button>
               <button class="chip-btn ${skinHandState.eyeMode === 'cutaway' ? 'active' : ''}" data-eyemode="cutaway">Optics Cutaway</button>
               ${
                 skinHandState.eyeMode === 'gaze'
                   ? `<span class="dock-cat-label" style="margin-left:6px">CN Palsy</span>
                      <button class="chip-btn ${skinHandState.eyePalsy === 'normal' ? 'active' : ''}" data-epalsy="normal">Normal</button>
                      <button class="chip-btn ${skinHandState.eyePalsy === 'cn3' ? 'active' : ''}" data-epalsy="cn3">CN III (Down &amp; Out)</button>
                      <button class="chip-btn ${skinHandState.eyePalsy === 'cn4' ? 'active' : ''}" data-epalsy="cn4">CN IV (SO4)</button>
                      <button class="chip-btn ${skinHandState.eyePalsy === 'cn6' ? 'active' : ''}" data-epalsy="cn6">CN VI (LR6)</button>`
                   : ''
               }
             </div>`
          : skinHandState.subMode === 'embryology'
          ? `<div class="chip-grid">
              <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 10px;" id="embPlayBtn">${skinHandState.embryoPlaying ? '⏸ Pause' : '▶ Play 0–40w'}</button>
              <button class="chip-btn" data-ewk="1">Wk 1 Fertilize</button>
              <button class="chip-btn" data-ewk="8">Wk 8 Embryo</button>
              <button class="chip-btn" data-ewk="20">Wk 20 Scan</button>
              <button class="chip-btn" data-ewk="30">Wk 30 Lungs</button>
              <button class="chip-btn" data-ewk="40">Wk 40 Birth</button>
            </div>
            <div class="slider-row" style="min-width:155px;margin-top:0;">
              <span>Wk</span>
              <input type="range" id="embWeekSlider" min="1" max="40" step="1" value="${Math.round(skinHandState.embryoWeek)}" />
              <span class="telemetry-pill" id="teleEmbryo">Week ${Math.round(skinHandState.embryoWeek)}</span>
            </div>`
          : skinHandState.subMode === 'spermatogenesis'
          ? `<div class="chip-grid">
              <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 10px;" id="spermPlayBtn">${skinHandState.spermPlaying ? '⏸ Pause' : '▶ Animate'}</button>
              <button class="chip-btn ${skinHandState.spermFocus === 'overview' ? 'active' : ''}" data-spf="overview">🔬 Full Overview</button>
              <button class="chip-btn ${skinHandState.spermFocus === 'testis' ? 'active' : ''}" data-spf="testis">1. Testis Cut</button>
              <button class="chip-btn ${skinHandState.spermFocus === 'tubule' ? 'active' : ''}" data-spf="tubule">2. Tubule Cut</button>
              <button class="chip-btn ${skinHandState.spermFocus === 'meiosis' ? 'active' : ''}" data-spf="meiosis">3. Meiosis Tree</button>
            </div>
            <span class="telemetry-pill" id="teleSperm">64–74d · 1×2n → 4 Sperm</span>`
          : skinHandState.subMode === 'nail_3d'
          ? `<div class="chip-grid">
              <button class="chip-btn ${skinHandState.nailDigit === 'hand' ? 'active' : ''}" data-ndig="hand">✋ Hand Fingernail</button>
              <button class="chip-btn ${skinHandState.nailDigit === 'foot' ? 'active' : ''}" data-ndig="foot">🦶 Foot (5 Toes)</button>
              <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 10px;" id="nailExpBtn">${skinHandState.nailExploded ? '🧩 Assemble Layers' : '💥 Explode 7 Layers'}</button>
            </div>
            <span class="telemetry-pill" id="teleNailHair">Hard α-Keratin · 7 Layers</span>`
          : skinHandState.subMode === 'hair_3d'
          ? `<div class="chip-grid">
              <button class="chip-btn ${!skinHandState.hairDamaged ? 'active' : ''}" id="hairHealthyBtn">💇 Healthy Cuticle</button>
              <button class="chip-btn ${skinHandState.hairDamaged ? 'active' : ''}" id="hairDmgBtn">⚡ Heat/Bleach Damage</button>
              <button class="chip-btn ${skinHandState.hairGoosebumps ? 'active' : ''}" id="hairGooseBtn">🥶 Arrector Pili</button>
            </div>
            <span class="telemetry-pill" id="teleNailHair">Cuticle → Cortex → α-Helix</span>`
          : skinHandState.subMode === 'skin_histology'
          ? `<div class="chip-grid">
              <button class="chip-btn ${skinHandState.skinTemp === 'hot' ? 'active' : ''}" data-temp="hot">🥵 Hot (Sweating)</button>
              <button class="chip-btn ${skinHandState.skinTemp === 'normal' ? 'active' : ''}" data-temp="normal">😌 Normal 37°C</button>
              <button class="chip-btn ${skinHandState.skinTemp === 'cold' ? 'active' : ''}" data-temp="cold">🥶 Cold (Goosebumps)</button>
            </div>`
          : skinHandState.subMode === 'hand_wrist'
          ? `<div class="chip-grid"><button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="carpalRelBtn">${skinHandState.carpalReleased ? '↩ Restore Ligament' : '🔪 Release Carpal Ligament'}</button><button class="chip-btn ${!skinHandState.showMuscles ? 'active' : ''}" id="ghostMusclesBtn">${skinHandState.showMuscles ? '◐ Ghost Muscles' : '💪 Show Muscles'}</button></div>`
          : skinHandState.subMode === 'leg_knee'
          ? `<button class="chip-btn ${!skinHandState.showMuscles ? 'active' : ''}" id="ghostMusclesBtn">${skinHandState.showMuscles ? '◐ Ghost Muscles (See Bones & Nerves)' : '💪 Show Leg Muscles'}</button>`
          : skinHandState.subMode === 'male_repro'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="maleCircBtn">${skinHandState.maleCircumcised ? '↩ Show Before Circumcision' : '✨ Show After Circumcision'}</button>`
          : ''
      }
    `;
    bottomDock.querySelectorAll('[data-shgroup]').forEach((gb) => {
      gb.addEventListener('click', () => {
        const g = gb.dataset.shgroup;
        const firstByGroup = { repro: 'female_repro', ent: 'eye_3d', skin_limbs: 'skin_histology' };
        const nextSub = firstByGroup[g] || 'female_repro';
        skinHandState.subMode = nextSub;
        activePinCard = null;
        if (quickStudyCard) quickStudyCard.classList.add('hidden');
        engine.setSkinHandView('default');
        engine.skinHandMod.setParams({ subMode: nextSub, maleCircumcised: skinHandState.maleCircumcised, showMuscles: skinHandState.showMuscles });
        const cam = engine.skinHandMod.getCameraForSubMode(nextSub);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-temp]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.skinTemp = b.dataset.temp;
        engine.skinHandMod.setParams({ skinTemp: skinHandState.skinTemp });
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-eyemode]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.eyeMode = b.dataset.eyemode;
        engine.skinHandMod.setParams({ eyeMode: skinHandState.eyeMode, eyeGaze: skinHandState.eyeGaze, eyePalsy: skinHandState.eyePalsy });
        if (skinHandState.eyeMode === 'gaze') engine.flyTo([-2.05, 0.56, 2.75], [0.04, 0.0, -0.32], 0.45);
        else engine.flyTo([0.45, 0.08, 4.45], [0.38, 0.0, 0], 0.45);
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-epalsy]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.eyePalsy = b.dataset.epalsy;
        engine.skinHandMod.setParams({ eyePalsy: skinHandState.eyePalsy });
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-sh]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.subMode = b.dataset.sh;
        activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
        if (skinHandState.subMode === 'embryology') {
          engine.setSkinHandView('embryology');
          engine.embryoMod.setParams({ week: skinHandState.embryoWeek, playing: skinHandState.embryoPlaying });
        } else if (skinHandState.subMode === 'spermatogenesis') {
          engine.setSkinHandView('spermatogenesis');
          engine.spermMod.setParams({ focus: skinHandState.spermFocus, playing: skinHandState.spermPlaying });
        } else if (skinHandState.subMode === 'nail_3d' || skinHandState.subMode === 'hair_3d') {
          engine.setSkinHandView('nail_hair');
          engine.nailHairMod.setParams({ subMode: skinHandState.subMode, nailDigit: skinHandState.nailDigit, nailExploded: skinHandState.nailExploded, hairDamaged: skinHandState.hairDamaged, hairGoosebumps: skinHandState.hairGoosebumps });
        } else {
          engine.setSkinHandView('default');
          engine.skinHandMod.setParams({ subMode: skinHandState.subMode, maleCircumcised: skinHandState.maleCircumcised, showMuscles: skinHandState.showMuscles });
          const cam = engine.skinHandMod.getCameraForSubMode && engine.skinHandMod.getCameraForSubMode(skinHandState.subMode);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        }
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-ndig]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.nailDigit = b.dataset.ndig;
        engine.nailHairMod.setParams({ nailDigit: skinHandState.nailDigit });
        renderSkinHandGuide();
        renderBottomDock();
      });
    });
    const neBtn = document.getElementById('nailExpBtn');
    if (neBtn) {
      neBtn.addEventListener('click', () => {
        skinHandState.nailExploded = !skinHandState.nailExploded;
        engine.nailHairMod.setParams({ nailExploded: skinHandState.nailExploded });
        renderBottomDock();
      });
    }
    const hhBtn = document.getElementById('hairHealthyBtn');
    if (hhBtn) {
      hhBtn.addEventListener('click', () => {
        skinHandState.hairDamaged = false;
        engine.nailHairMod.setParams({ hairDamaged: false });
        renderSkinHandGuide();
        renderBottomDock();
      });
    }
    const hdBtn = document.getElementById('hairDmgBtn');
    if (hdBtn) {
      hdBtn.addEventListener('click', () => {
        skinHandState.hairDamaged = true;
        engine.nailHairMod.setParams({ hairDamaged: true });
        renderSkinHandGuide();
        renderBottomDock();
      });
    }
    const hgBtn = document.getElementById('hairGooseBtn');
    if (hgBtn) {
      hgBtn.addEventListener('click', () => {
        skinHandState.hairGoosebumps = !skinHandState.hairGoosebumps;
        engine.nailHairMod.setParams({ hairGoosebumps: skinHandState.hairGoosebumps });
        renderBottomDock();
      });
    }
    const spPlay = document.getElementById('spermPlayBtn');
    if (spPlay) {
      spPlay.addEventListener('click', () => {
        skinHandState.spermPlaying = !skinHandState.spermPlaying;
        engine.spermMod.setParams({ playing: skinHandState.spermPlaying });
        renderBottomDock();
      });
    }
    bottomDock.querySelectorAll('[data-spf]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.spermFocus = b.dataset.spf;
        engine.spermMod.setParams({ focus: skinHandState.spermFocus });
        const cam = engine.spermMod.getCameraForFocus(skinHandState.spermFocus);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        renderBottomDock();
      });
    });
    const embPlay = document.getElementById('embPlayBtn');
    if (embPlay) {
      embPlay.addEventListener('click', () => {
        skinHandState.embryoPlaying = !skinHandState.embryoPlaying;
        engine.embryoMod.setParams({ playing: skinHandState.embryoPlaying });
        renderBottomDock();
      });
    }
    bottomDock.querySelectorAll('[data-ewk]').forEach((b) => {
      b.addEventListener('click', () => {
        skinHandState.embryoPlaying = false;
        skinHandState.embryoWeek = parseInt(b.dataset.ewk, 10);
        engine.embryoMod.setParams({ playing: false, week: skinHandState.embryoWeek });
        renderBottomDock();
      });
    });
    const embSl = document.getElementById('embWeekSlider');
    if (embSl) {
      embSl.addEventListener('input', () => {
        skinHandState.embryoPlaying = false;
        skinHandState.embryoWeek = parseInt(embSl.value, 10);
        engine.embryoMod.setParams({ playing: false, week: skinHandState.embryoWeek });
        const playBtn = document.getElementById('embPlayBtn');
        if (playBtn) playBtn.textContent = '▶ Play 0–40w';
      });
    }
    const relBtn = document.getElementById('carpalRelBtn');
    if (relBtn) {
      relBtn.addEventListener('click', () => {
        skinHandState.carpalReleased = !skinHandState.carpalReleased;
        engine.skinHandMod.setParams({ carpalReleased: skinHandState.carpalReleased });
        renderBottomDock();
      });
    }
    const gmBtn = document.getElementById('ghostMusclesBtn');
    if (gmBtn) {
      gmBtn.addEventListener('click', () => {
        skinHandState.showMuscles = !skinHandState.showMuscles;
        engine.skinHandMod.setParams({ showMuscles: skinHandState.showMuscles });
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
    const pv = POCUS_VIEWS[bloodState.pocusView] || POCUS_VIEWS.plax;
    const pres = CORONARY_PRESETS[bloodState.pocusTerritory] || CORONARY_PRESETS.normal;
    bottomDock.innerHTML = `
      <div class="dock-row">
        <button class="chip-btn ${bloodState.viewMode === 'circulation' ? 'active' : ''}" id="bloodCircTab">Full-Body Flow</button>
        <button class="chip-btn ${bloodState.viewMode === 'ecg_valves' ? 'active' : ''}" id="bloodEcgTab">Heart ECG &amp; Valves</button>
        <button class="chip-btn ${bloodState.viewMode === 'pocus_echo' ? 'active' : ''}" id="bloodPocusTab">Echo / POCUS</button>
      </div>
      ${
        bloodState.viewMode === 'pocus_echo'
          ? `<div class="dock-row">
              <span class="dock-cat-label">View</span>
              ${POCUS_VIEW_LIST.map((vid) => `<button class="chip-btn ${bloodState.pocusView === vid ? 'active' : ''}" data-pview="${vid}">${POCUS_VIEWS[vid].short}</button>`).join('')}
              <span class="dock-cat-label" style="margin-left:5px">MI</span>
              ${Object.values(CORONARY_PRESETS).map((c) => `<button class="chip-btn ${bloodState.pocusTerritory === c.id ? 'active' : ''}" data-pterr="${c.id}">${c.short}</button>`).join('')}
              <span class="telemetry-pill" id="teleBlood">${pv.short} · EF ${pres.lvef}% · WMSI ${pres.wmsi}</span>
            </div>`
          : bloodState.viewMode === 'ecg_valves'
          ? `<div class="dock-row">
              <span class="dock-cat-label">Rhythm</span>
              <button class="chip-btn ${bloodState.rhythm === 'sinus' ? 'active' : ''}" data-rh="sinus">Normal Sinus</button>
              <button class="chip-btn ${bloodState.rhythm === 'afib' ? 'active' : ''}" data-rh="afib">AFib</button>
              <button class="chip-btn ${bloodState.rhythm === 'avblock' ? 'active' : ''}" data-rh="avblock">3rd° AV Block</button>
              <button class="chip-btn ${bloodState.rhythm === 'stemi' ? 'active' : ''}" data-rh="stemi">Acute STEMI</button>
              <button class="chip-btn ${bloodState.rhythm === 'vtach' ? 'active' : ''}" data-rh="vtach">VTach (165)</button>
              <span class="telemetry-pill" id="teleBlood">72 BPM · Normal Sinus</span>
            </div>`
          : `<div class="dock-row">
              <span class="telemetry-pill" id="teleBlood">72 BPM · CO: 5.0 L/min</span>
              <div class="slider-row" style="min-width:125px;margin-top:0;">
                <span>BPM</span>
                <input type="range" id="bpmSlider" min="45" max="180" value="${bloodState.bpm}" />
              </div>
              <button class="chip-btn" data-bpm="55">Sleep 55</button>
              <button class="chip-btn" data-bpm="72">Rest 72</button>
              <button class="chip-btn" data-bpm="140">Run 140</button>
              <button class="chip-btn" id="bloodHeartBtn">Heart Zoom</button>
            </div>`
      }
    `;
    document.getElementById('bloodCircTab').addEventListener('click', () => {
      bloodState.viewMode = 'circulation';
      engine.bloodMod.setParams({ viewMode: 'circulation' });
      engine.setCameraPreset('front');
      renderBloodGuide();
      renderBottomDock();
    });
    document.getElementById('bloodEcgTab').addEventListener('click', () => {
      bloodState.viewMode = 'ecg_valves';
      engine.bloodMod.setParams({ viewMode: 'ecg_valves', rhythm: bloodState.rhythm });
      engine.setCameraPreset('ecg');
      renderBloodGuide();
      renderBottomDock();
    });
    document.getElementById('bloodPocusTab').addEventListener('click', () => {
      bloodState.viewMode = 'pocus_echo';
      stethoscope.stop();
      engine.bloodMod.setParams({
        viewMode: 'pocus_echo',
        pocusView: bloodState.pocusView,
        pocusTerritory: bloodState.pocusTerritory,
      });
      const cam = engine.bloodMod.getPocusCamera(bloodState.pocusView);
      if (cam) engine.flyTo(cam.pos, cam.target, 0.48);
      renderBloodGuide();
      renderBottomDock();
    });
    bottomDock.querySelectorAll('[data-pview]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.pocusView = b.dataset.pview;
        bloodState.pocusAltImg = false;
        engine.bloodMod.setParams({ pocusView: bloodState.pocusView });
        const cam = engine.bloodMod.getPocusCamera(bloodState.pocusView);
        if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        renderBloodGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-pterr]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.pocusTerritory = b.dataset.pterr;
        bloodState.pocusSelectedSeg = null;
        engine.bloodMod.setParams({ pocusTerritory: bloodState.pocusTerritory });
        renderBloodGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-rh]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.rhythm = b.dataset.rh;
        engine.bloodMod.setParams({ rhythm: bloodState.rhythm });
        renderBloodGuide();
        renderBottomDock();
      });
    });
    const sl = document.getElementById('bpmSlider');
    if (sl) {
      sl.addEventListener('input', () => {
        bloodState.bpm = parseInt(sl.value, 10);
        engine.bloodMod.setParams({ bpm: bloodState.bpm });
      });
    }
    bottomDock.querySelectorAll('[data-bpm]').forEach((b) => {
      b.addEventListener('click', () => {
        bloodState.bpm = parseInt(b.dataset.bpm, 10);
        if (sl) sl.value = bloodState.bpm;
        engine.bloodMod.setParams({ bpm: bloodState.bpm });
      });
    });
    const bhBtn = document.getElementById('bloodHeartBtn');
    if (bhBtn) bhBtn.addEventListener('click', () => engine.setCameraPreset('heart'));
  } else if (currentMode === 'physio') {
    const activePhysioGroup =
      physioState.sub === 'digestive' ? 'gi_renal'
      : physioState.sub === 'endo_immune' ? 'systems'
      : 'msk_resp';
    bottomDock.innerHTML = `
      <div class="dock-row dock-group-tabs">
        <button class="chip-btn dock-group-btn ${activePhysioGroup === 'gi_renal' ? 'active' : ''}" data-pgroup="gi_renal">GI / Renal</button>
        <button class="chip-btn dock-group-btn ${activePhysioGroup === 'systems' ? 'active' : ''}" data-pgroup="systems">Systems (Endocrine / Immune)</button>
        <button class="chip-btn dock-group-btn ${activePhysioGroup === 'msk_resp' ? 'active' : ''}" data-pgroup="msk_resp">MSK / Resp</button>
      </div>
      <div class="dock-row">
        ${
          activePhysioGroup === 'gi_renal'
            ? `<button class="chip-btn ${physioState.sub === 'digestive' && physioState.digestSub === 'gi_tract' ? 'active' : ''}" data-ps="gi_tract">Eating &amp; GI</button>
               <button class="chip-btn ${physioState.sub === 'digestive' && physioState.digestSub === 'liver_bile' ? 'active' : ''}" data-ps="liver_bile">Liver &amp; Bile</button>
               <button class="chip-btn ${physioState.sub === 'digestive' && physioState.digestSub === 'renal_urinary' ? 'active' : ''}" data-ps="renal_urinary">Kidney</button>
               <button class="chip-btn ${physioState.sub === 'digestive' && physioState.digestSub === 'villus_micro' ? 'active' : ''}" data-ps="villus_micro">Villus</button>`
            : activePhysioGroup === 'systems'
            ? `<button class="chip-btn ${physioState.sub === 'endo_immune' && physioState.endoImmSub === 'endocrine' ? 'active' : ''}" data-ps="endocrine">Endocrine</button>
               <button class="chip-btn ${physioState.sub === 'endo_immune' && physioState.endoImmSub === 'immune' ? 'active' : ''}" data-ps="immune">Immune</button>`
            : `<button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'arm' ? 'active' : ''}" data-ps="arm">Arm</button>
               <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'knee' ? 'active' : ''}" data-ps="knee">Knee</button>
               <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'ankle' ? 'active' : ''}" data-ps="ankle">Ankle Gait</button>
               <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'jaw' ? 'active' : ''}" data-ps="jaw">Jaw / TMJ</button>
               <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'hip' ? 'active' : ''}" data-ps="hip">Hip</button>
               <button class="chip-btn ${physioState.sub === 'muscle' && physioState.region === 'breathing' ? 'active' : ''}" data-ps="breathing">Breathing</button>
               <button class="chip-btn ${physioState.sub === 'chemical' && physioState.chemSub === 'gas_exchange' ? 'active' : ''}" data-ps="gas">Alveoli O₂</button>
               <button class="chip-btn ${physioState.sub === 'chemical' && physioState.chemSub === 'muscle_atp' ? 'active' : ''}" data-ps="atp">Muscle ATP</button>`
        }
      </div>
      ${
        physioState.sub === 'endo_immune' && physioState.endoImmSub === 'endocrine'
          ? `<div class="chip-grid">
              <button class="chip-btn ${physioState.endocrineMode === 'normal' ? 'active' : ''}" data-emode="normal">⚖️ Normal</button>
              <button class="chip-btn ${physioState.endocrineMode === 'high_sugar' ? 'active' : ''}" data-emode="high_sugar">🍬 High Sugar (Insulin)</button>
              <button class="chip-btn ${physioState.endocrineMode === 't1dm' ? 'active' : ''}" data-emode="t1dm">⚠️ Type 1 Diabetes</button>
              <button class="chip-btn ${physioState.endocrineMode === 'graves' ? 'active' : ''}" data-emode="graves">🔥 Graves' Thyroid</button>
              <span class="telemetry-pill" id="telePhysio">Homeostasis</span>
            </div>`
          : physioState.sub === 'endo_immune' && physioState.endoImmSub === 'immune'
          ? `<div class="chip-grid">
              <button class="chip-btn ${physioState.immuneMode === 'primary' ? 'active' : ''}" data-imode="primary">🦠 First Infection</button>
              <button class="chip-btn ${physioState.immuneMode === 'vaccine' ? 'active' : ''}" data-imode="vaccine">💉 Vaccinated (5× Memory Surge!)</button>
              <span class="telemetry-pill" id="telePhysio">Innate → Adaptive IgG</span>
            </div>`
          : physioState.sub === 'digestive' && physioState.digestSub === 'gi_tract'
          ? `<div class="chip-grid">
              <button class="btn btn-primary" style="flex:0 0 auto;padding:5px 10px;" id="giPlayBtn">${physioState.digestPlaying ? '⏸ Pause' : '▶ Eat / Play'}</button>
              <button class="chip-btn" data-gistage="0">1. Eat/Esoph</button>
              <button class="chip-btn" data-gistage="1">2. Stomach</button>
              <button class="chip-btn" data-gistage="2">3. Bile/Panc</button>
              <button class="chip-btn" data-gistage="3">4. Absorb</button>
              <button class="chip-btn" data-gistage="4">5. Colon</button>
              <span class="telemetry-pill" id="telePhysio">1. Mouth &amp; Esophagus · pH 6.8</span>
            </div>`
          : physioState.sub === 'digestive' && physioState.digestSub === 'villus_micro'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="celiacBtn">${physioState.celiacAtrophy ? '✅ Restore Healthy Villi' : '🌾 Simulate Celiac Villous Atrophy'}</button><span class="telemetry-pill" id="telePhysio">${physioState.celiacAtrophy ? 'Flattened Villi — Malabsorption!' : 'Healthy Brush Border (~600× Area)'}</span>`
          : physioState.sub === 'digestive' && physioState.digestSub === 'liver_bile'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="cckBtn">${physioState.cckMeal ? '😌 Fasting Baseline' : '🍔 Trigger Fatty Meal (CCK Bile Squeeze!)'}</button><span class="telemetry-pill" id="telePhysio">${physioState.cckMeal ? 'CCK Active — Squirting Bile!' : 'Blood INWARD · Green Bile OUTWARD'}</span>`
          : physioState.sub === 'digestive' && physioState.digestSub === 'renal_urinary'
          ? `<div class="chip-grid">
              <button class="chip-btn ${physioState.renalMode === 'normal' ? 'active' : ''}" data-rmode="normal">💧 Normal Hydration</button>
              <button class="chip-btn ${physioState.renalMode === 'adh_dehydrated' ? 'active' : ''}" data-rmode="adh_dehydrated">🏜️ Dehydrated (High ADH)</button>
              <button class="chip-btn ${physioState.renalMode === 'voiding' ? 'active' : ''}" data-rmode="voiding">🚽 Void Bladder</button>
              <span class="telemetry-pill" id="telePhysio">GFR 125 mL/min</span>
            </div>`
          : physioState.sub === 'muscle' && physioState.region === 'ankle'
          ? `<div class="dock-row">
               <button class="chip-btn ${physioState.gaitMode === 'cycle' ? 'active' : ''}" data-gait="cycle">Auto Gait</button>
               <button class="chip-btn ${physioState.gaitMode === 'heel_strike' ? 'active' : ''}" data-gait="heel_strike">1. Heel</button>
               <button class="chip-btn ${physioState.gaitMode === 'flat_foot' ? 'active' : ''}" data-gait="flat_foot">2. Flat</button>
               <button class="chip-btn ${physioState.gaitMode === 'push_off' ? 'active' : ''}" data-gait="push_off">3. Push-Off</button>
               <button class="chip-btn ${physioState.gaitMode === 'toe_off' ? 'active' : ''}" data-gait="toe_off">4. Toe-Off</button>
               <button class="chip-btn ${physioState.gaitMode === 'heel_raise' ? 'active' : ''}" data-gait="heel_raise">32° Heel-Raise</button>
               <span class="telemetry-pill" id="telePhysio">Ankle Gait Live</span>
             </div>`
          : physioState.sub === 'muscle'
          ? `<div class="dock-row"><div class="slider-row" style="min-width:130px;margin-top:0;"><span>Move</span><input type="range" id="flexSlider" min="5" max="132" value="${physioState.flexionDeg}" /></div><span class="telemetry-pill" id="telePhysio">Active</span></div>`
          : physioState.chemSub === 'muscle_atp'
          ? `<button class="btn btn-primary" style="flex:0 0 auto;padding:5px 11px;" id="fireImpBtn">⚡ Fire Impulse</button><span class="telemetry-pill" id="telePhysio">Ready</span>`
          : `<span class="telemetry-pill" id="telePhysio">Hb + 4 O₂ ⇌ Hb(O₂)₄</span>`
      }
    `;
    bottomDock.querySelectorAll('[data-pgroup]').forEach((gb) => {
      gb.addEventListener('click', () => {
        const g = gb.dataset.pgroup;
        activePinCard = null;
        if (quickStudyCard) quickStudyCard.classList.add('hidden');
        if (g === 'gi_renal') {
          physioState.sub = 'digestive';
          engine.setPhysioSub('digestive');
          engine.digestMod.setParams({
            subMode: physioState.digestSub,
            playing: physioState.digestPlaying,
            celiacAtrophy: physioState.celiacAtrophy,
            cckMeal: physioState.cckMeal,
            renalMode: physioState.renalMode,
          });
          const cam = engine.digestMod.getCameraForSubMode(physioState.digestSub);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        } else if (g === 'systems') {
          physioState.sub = 'endo_immune';
          engine.setPhysioSub('endo_immune');
          engine.endoImmMod.setParams({
            subMode: physioState.endoImmSub,
            endocrineMode: physioState.endocrineMode,
            immuneMode: physioState.immuneMode,
          });
          const cam = engine.endoImmMod.getCameraForSubMode(physioState.endoImmSub);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        } else {
          physioState.sub = 'muscle';
          physioState.autoAnimate = true;
          engine.setPhysioSub('muscle');
          engine.muscleMod.setParams({ region: physioState.region, autoAnimate: true });
          const cam = engine.muscleMod.getCameraForRegion && engine.muscleMod.getCameraForRegion(physioState.region);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        }
        renderPhysioGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-ps]').forEach((b) => {
      b.addEventListener('click', () => {
        const v = b.dataset.ps;
        activePinCard = null;
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
        if (['endocrine', 'immune'].includes(v)) {
          physioState.sub = 'endo_immune';
          physioState.endoImmSub = v;
          engine.setPhysioSub('endo_immune');
          engine.endoImmMod.setParams({
            subMode: v,
            endocrineMode: physioState.endocrineMode,
            immuneMode: physioState.immuneMode,
          });
          const cam = engine.endoImmMod.getCameraForSubMode(v);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        } else if (['gi_tract', 'villus_micro', 'liver_bile', 'renal_urinary'].includes(v)) {
          physioState.sub = 'digestive';
          physioState.digestSub = v;
          engine.setPhysioSub('digestive');
          engine.digestMod.setParams({
            subMode: v,
            playing: physioState.digestPlaying,
            celiacAtrophy: physioState.celiacAtrophy,
            cckMeal: physioState.cckMeal,
            renalMode: physioState.renalMode,
          });
          const cam = engine.digestMod.getCameraForSubMode(v);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
        } else if (['arm', 'knee', 'ankle', 'jaw', 'hip', 'breathing'].includes(v)) {
          physioState.sub = 'muscle';
          physioState.region = v;
          physioState.muscleOiiaKey = null;
          physioState.autoAnimate = true;
          engine.setPhysioSub('muscle');
          engine.muscleMod.setParams({ region: v, autoAnimate: true });
          const cam = engine.muscleMod.getCameraForRegion && engine.muscleMod.getCameraForRegion(v);
          if (cam) engine.flyTo(cam.pos, cam.target, 0.45);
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
    bottomDock.querySelectorAll('[data-gait]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.gaitMode = b.dataset.gait;
        physioState.autoAnimate = physioState.gaitMode === 'cycle';
        engine.muscleMod.setParams({ gaitMode: physioState.gaitMode });
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-emode]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.endocrineMode = b.dataset.emode;
        engine.endoImmMod.setParams({ endocrineMode: physioState.endocrineMode });
        renderPhysioGuide();
        renderBottomDock();
      });
    });
    bottomDock.querySelectorAll('[data-imode]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.immuneMode = b.dataset.imode;
        engine.endoImmMod.setParams({ immuneMode: physioState.immuneMode });
        renderPhysioGuide();
        renderBottomDock();
      });
    });
    const giPlay = document.getElementById('giPlayBtn');
    if (giPlay) {
      giPlay.addEventListener('click', () => {
        physioState.digestPlaying = !physioState.digestPlaying;
        engine.digestMod.setParams({ playing: physioState.digestPlaying });
        renderBottomDock();
      });
    }
    bottomDock.querySelectorAll('[data-gistage]').forEach((b) => {
      b.addEventListener('click', () => {
        engine.digestMod.setParams({ stageIdx: parseInt(b.dataset.gistage, 10) });
      });
    });
    const celBtn = document.getElementById('celiacBtn');
    if (celBtn) {
      celBtn.addEventListener('click', () => {
        physioState.celiacAtrophy = !physioState.celiacAtrophy;
        engine.digestMod.setParams({ celiacAtrophy: physioState.celiacAtrophy });
        renderPhysioGuide();
        renderBottomDock();
      });
    }
    const cckBtn = document.getElementById('cckBtn');
    if (cckBtn) {
      cckBtn.addEventListener('click', () => {
        physioState.cckMeal = !physioState.cckMeal;
        engine.digestMod.setParams({ cckMeal: physioState.cckMeal });
        renderPhysioGuide();
        renderBottomDock();
      });
    }
    bottomDock.querySelectorAll('[data-rmode]').forEach((b) => {
      b.addEventListener('click', () => {
        physioState.renalMode = b.dataset.rmode;
        engine.digestMod.setParams({ renalMode: physioState.renalMode });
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
  } else if (mode === 'skin_hand' && skinHandState.subMode === 'embryology' && data.week) {
    skinHandState.embryoWeek = data.week;
    const el = document.getElementById('teleEmbryo');
    if (el) el.textContent = `Wk ${data.week} · ${data.stageTitle.replace(/^Week[^·]*·\s*/, '')}`;
    const sl = document.getElementById('embWeekSlider');
    if (sl && skinHandState.embryoPlaying) sl.value = data.week;
  } else if (mode === 'skin_hand' && skinHandState.subMode === 'spermatogenesis' && data.statusLabel) {
    const el = document.getElementById('teleSperm');
    if (el) el.textContent = data.statusLabel;
  } else if (mode === 'skin_hand' && (skinHandState.subMode === 'nail_3d' || skinHandState.subMode === 'hair_3d') && data.statusLabel) {
    const el = document.getElementById('teleNailHair');
    if (el) el.textContent = data.statusLabel;
  } else if (mode === 'nervous') {
    const el = document.getElementById('teleNervous');
    if (el && data.conductionVelocity) el.textContent = data.conductionVelocity;
  } else if (mode === 'blood') {
    const el = document.getElementById('teleBlood');
    if (el) {
      if (data.viewMode === 'pocus_echo') {
        const pv = POCUS_VIEWS[bloodState.pocusView] || POCUS_VIEWS.plax;
        const pres = CORONARY_PRESETS[bloodState.pocusTerritory] || CORONARY_PRESETS.normal;
        el.textContent = `${pv.short} · EF ${pres.lvef}% · WMSI ${pres.wmsi}`;
      } else {
        el.textContent = data.viewMode === 'ecg_valves' ? `${data.bpm} BPM · ${data.cyclePhase}` : `${data.bpm} BPM · CO: ${data.cardiacOutput} · ${data.cyclePhase}`;
      }
    }
    if (data.viewMode === 'ecg_valves' && (Array.isArray(data.ecgStrip) && data.ecgStrip.length > 4)) {
      const strip = data.ecgStrip;
      const sndEl = document.getElementById('ecgSoundBadge');
      if (sndEl && data.heartSound) {
        sndEl.textContent = data.heartSound;
        sndEl.classList.toggle('pulse', data.heartSound !== 'DIASTOLE');
      }
      const cv = document.getElementById('liveEcgCanvas');
      if (cv) {
        const ctx = cv.getContext('2d');
        const W = cv.width, H = cv.height;
        const isDanger = data.rhythm === 'stemi' || data.rhythm === 'vtach';
        const isWarn = data.rhythm === 'afib' || data.rhythm === 'avblock';
        const traceCol = isDanger ? '#f87171' : isWarn ? '#fbbf24' : '#34d399';
        ctx.fillStyle = '#050d0c';
        ctx.fillRect(0, 0, W, H);
        // Minor + Major ECG calibration grid (1mm / 5mm hospital paper style)
        ctx.strokeStyle = isDanger ? 'rgba(248,113,113,0.10)' : 'rgba(16,185,129,0.12)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < W; gx += 16) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
        for (let gy = 0; gy < H; gy += 16) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
        ctx.strokeStyle = isDanger ? 'rgba(248,113,113,0.22)' : 'rgba(16,185,129,0.24)';
        for (let gx = 0; gx < W; gx += 80) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
        // Baseline reference
        const baseY = H * 0.68;
        ctx.strokeStyle = 'rgba(148,163,184,0.18)';
        ctx.beginPath(); ctx.moveTo(0, baseY); ctx.lineTo(W, baseY); ctx.stroke();
        // Glowing phosphor ECG trace (full 2.4s sliding Lead II strip!)
        ctx.save();
        ctx.shadowColor = traceCol;
        ctx.shadowBlur = 7;
        ctx.strokeStyle = traceCol;
        ctx.lineWidth = 2.1;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let lastX = 0, lastY = baseY;
        for (let i = 0; i < strip.length; i++) {
          const x = (i / (strip.length - 1)) * (W - 8) + 2;
          const y = baseY - strip[i] * (H * 0.46);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          lastX = x; lastY = y;
        }
        ctx.stroke();
        // Leading phosphor beam dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lastX, lastY, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (mode === 'physio') {
    stepBanner.classList.remove('active');
    const el = document.getElementById('telePhysio');
    if (physioState.sub === 'digestive' || physioState.sub === 'endo_immune') {
      if (el && data.stageLabel) el.textContent = data.stageLabel;
    } else {
      if (!el) return;
      if (physioState.sub === 'muscle' && data.flexionDeg !== undefined) {
        el.textContent = `${data.bicepsState}`;
        const sl = document.getElementById('flexSlider');
        if (sl && physioState.autoAnimate) sl.value = data.flexionDeg;
        if (data.achillesLoadPct !== undefined) {
          const av = document.getElementById('achLoadVal');
          const ab = document.getElementById('achLoadBar');
          const wv = document.getElementById('windLoadVal');
          const wb = document.getElementById('windLoadBar');
          if (av) av.textContent = data.achillesRupture ? '0% (RUPTURED)' : `${data.achillesLoadPct}%`;
          if (ab) ab.style.width = `${data.achillesLoadPct}%`;
          if (wv) wv.textContent = `${data.windlassPct}%`;
          if (wb) wb.style.width = `${data.windlassPct}%`;

          // Live Synchronized Gait Kinematics Curve (Ankle° + Achilles Tendon Load + Windlass Tension!)
          const gcv = document.getElementById('gaitCurveCanvas');
          if (gcv) {
            const gctx = gcv.getContext('2d');
            const W = gcv.width, H = gcv.height;
            gctx.fillStyle = '#060b14';
            gctx.fillRect(0, 0, W, H);
            gctx.strokeStyle = 'rgba(148,163,184,0.12)';
            gctx.lineWidth = 1;
            for (let gx = W * 0.2; gx < W; gx += W * 0.2) { gctx.beginPath(); gctx.moveTo(gx, 0); gctx.lineTo(gx, H - 14); gctx.stroke(); }
            gctx.beginPath(); gctx.moveTo(0, H * 0.45); gctx.lineTo(W, H * 0.45); gctx.stroke();

            const drawCurve = (fn, col, dashed = false) => {
              gctx.save();
              gctx.strokeStyle = col;
              gctx.lineWidth = 1.8;
              if (dashed) gctx.setLineDash([4, 3]);
              gctx.beginPath();
              for (let x = 0; x <= W; x += 4) {
                const t = x / W;
                const y = (H - 18) - fn(t) * (H - 26) + 5;
                if (x === 0) gctx.moveTo(x, y); else gctx.lineTo(x, y);
              }
              gctx.stroke();
              gctx.restore();
            };
            const isR = Boolean(data.achillesRupture);
            drawCurve((t) => (isR ? 0.52 - t * 0.06 : 0.78 - t * 0.68), '#38bdf8');
            drawCurve((t) => (isR ? 0.03 : 0.12 + Math.max(0, (t - 0.2) / 0.8) * 0.84), '#f87171', isR);
            drawCurve((t) => (isR ? 0.05 : Math.max(0, (t - 0.42) / 0.58) * 0.92), '#fbbf24');

            // Live Moving Playhead!
            const px = Math.max(4, Math.min(W - 4, (data.gaitRatio ?? 0.5) * W));
            gctx.strokeStyle = 'rgba(255,255,255,0.65)';
            gctx.lineWidth = 1.2;
            gctx.beginPath(); gctx.moveTo(px, 2); gctx.lineTo(px, H - 14); gctx.stroke();
            gctx.fillStyle = '#ffffff';
            gctx.beginPath(); gctx.arc(px, (H - 18) - (isR ? 0.03 : data.achillesLoadPct / 100) * (H - 26) + 5, 3, 0, Math.PI * 2); gctx.fill();

            gctx.font = '700 8px JetBrains Mono, monospace';
            gctx.fillStyle = '#94a3b8';
            gctx.textAlign = 'center';
            ['Heel', 'Flat', 'Push', 'Toe', '32°'].forEach((lb, idx) => gctx.fillText(lb, (idx + 0.5) * (W / 5), H - 4));
          }
        }
        const pct = Math.max(0, Math.min(100, Math.round(((data.flexionDeg - 5) / 127) * 100)));
        const agV = document.getElementById('agLoadVal');
        const agB = document.getElementById('agLoadBar');
        const anV = document.getElementById('antLoadVal');
        const anB = document.getElementById('antLoadBar');
        if (agV && agB && anV && anB) {
          const agPct = (physioState.region === 'knee' || physioState.region === 'jaw') ? 100 - pct : pct;
          const anPct = physioState.region === 'breathing' ? pct : 100 - agPct;
          agV.textContent = `${agPct}%`;
          agB.style.width = `${agPct}%`;
          anV.textContent = `${anPct}%`;
          anB.style.width = `${anPct}%`;
        }
      } else if (data.stepLabel) {
        el.textContent = data.stepLabel;
      }
    }
  }
}

// =========================================================================
// DUOLINGO-STYLE STUDY PATH + 60-QUESTION OXBRIDGE / USMLE EXAM ENGINE
// =========================================================================
function getMedicalRank(xp) {
  let r = MEDICAL_RANKS[0];
  for (const cand of MEDICAL_RANKS) {
    if (xp >= cand.minXp) r = cand;
  }
  const idx = MEDICAL_RANKS.indexOf(r);
  const next = MEDICAL_RANKS[idx + 1] || null;
  return { current: r, next };
}

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function awardMastery(questionId, pts = 10) {
  let gained = pts;
  if (!studyProg.masteredIds.includes(questionId)) {
    studyProg.masteredIds.push(questionId);
    gained += 5; // first-time mastery bonus XP!
  }
  studyProg.xp += gained;
  if (quizRunType === 'daily' && quizAttempted >= quizDeck.length) {
    studyProg.dailyDoneDate = getTodayStr();
  }
  if (quizRunType === 'speed' && quizScore > (studyProg.bestSpeed || 0)) {
    studyProg.bestSpeed = quizScore;
  }
  saveProgress();
}

function showQuizSubView(viewName) {
  // viewName: 'path' | 'runner'
  quizPathHub.style.display = viewName === 'path' ? 'block' : 'none';
  quizRunnerView.style.display = viewName === 'runner' ? 'block' : 'none';
  document.getElementById('quizTabPathBtn').classList.toggle('active', viewName === 'path');
  document.getElementById('quizTabDailyBtn').classList.toggle('active', viewName === 'runner' && quizRunType === 'daily');
  document.getElementById('quizTabSpeedBtn').classList.toggle('active', viewName === 'runner' && quizRunType === 'speed');
  document.getElementById('quizTabAllBtn').classList.toggle('active', viewName === 'runner' && (quizRunType === 'all' || quizRunType === 'unit'));
  if (viewName === 'path') {
    stopQuizTimer();
    renderStudyPathHub();
  }
}

function renderStudyPathHub() {
  const { current, next } = getMedicalRank(studyProg.xp);
  const pctNext = next ? Math.min(100, Math.round(((studyProg.xp - current.minXp) / (next.minXp - current.minXp)) * 100)) : 100;
  const masteredSet = new Set(studyProg.masteredIds || []);
  const dailyDone = studyProg.dailyDoneDate === getTodayStr();

  quizModeBadge.textContent = 'STUDY PATH · ZERO LOGIN (AUTO-SAVED)';
  quizTimerEl.textContent = `${masteredSet.size}/60 Mastered`;

  quizPathHub.innerHTML = `
    <div class="xp-rank-card">
      <div class="xp-rank-top">
        <span>${current.badge} ${current.title}</span>
        <span style="color:var(--accent);">${studyProg.xp} XP</span>
      </div>
      <div class="xp-bar-track"><div class="xp-bar-fill" style="width:${pctNext}%;"></div></div>
      <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-muted);margin-top:5px;">
        <span>${next ? `Next: ${next.badge} ${next.title} (${next.minXp} XP)` : '🏆 Max Rank Achieved!'}</span>
        <span>⚡ Best 60s: ${studyProg.bestSpeed || 0} pts</span>
      </div>
    </div>

    <div class="action-row" style="margin-bottom:10px;">
      <button class="btn btn-primary" id="hubStartDailyBtn">${dailyDone ? '✅ Daily 5 Done (Replay)' : '📅 Start Daily 5 Challenge'}</button>
      <button class="btn" id="hubStartSpeedBtn">⚡ 60s Time Trial</button>
    </div>

    <div class="section-label" style="margin-top:4px;">6 Medical Study Units (Click Any Unit to Start)</div>
    ${STUDY_UNITS.map((u) => {
      const doneCnt = u.ids.filter((id) => masteredSet.has(id)).length;
      const pct = Math.round((doneCnt / u.ids.length) * 100);
      const uTitle = lang === 'bm' ? u.titleBm : u.title;
      return `
        <div class="unit-card" data-unit="${u.id}">
          <div class="unit-icon" style="background:${u.color};">${u.icon}</div>
          <div class="unit-body">
            <div class="unit-title">${uTitle}</div>
            <div class="unit-sub">${u.subtitle}</div>
            <div class="unit-prog-row">
              <div class="xp-bar-track" style="flex:1;height:5px;"><div class="xp-bar-fill" style="width:${pct}%;background:${u.color};"></div></div>
              <span>${doneCnt}/${u.ids.length} ${doneCnt === u.ids.length ? '✅' : ''}</span>
            </div>
          </div>
        </div>
      `;
    }).join('')}
  `;

  document.getElementById('hubStartDailyBtn').addEventListener('click', startDailyChallenge);
  document.getElementById('hubStartSpeedBtn').addEventListener('click', startSpeedTrial);
  quizPathHub.querySelectorAll('[data-unit]').forEach((card) => {
    card.addEventListener('click', () => {
      const u = STUDY_UNITS.find((x) => x.id === card.dataset.unit);
      if (u) startUnitQuiz(u);
    });
  });
}

function startUnitQuiz(unit) {
  quizRunType = 'unit';
  quizDeck = MEDICAL_EXAM_60.filter((q) => unit.ids.includes(q.id));
  quizIndex = 0;
  quizScore = 0;
  quizAttempted = 0;
  quizStreak = 0;
  quizSeconds = 0;
  quizModeBadge.textContent = `UNIT ${unit.unitNum} · ${unit.icon} (${quizDeck.length} Qs)`;
  showQuizSubView('runner');
  startQuizTimer(false);
  loadOsceStation();
}

function startDailyChallenge() {
  quizRunType = 'daily';
  // Deterministic daily 5-question pick based on today's date (same 5 questions all day!)
  const today = getTodayStr();
  let seed = 0;
  for (let i = 0; i < today.length; i++) seed = (seed * 31 + today.charCodeAt(i)) % 997;
  const picked = [];
  const pool = [...MEDICAL_EXAM_60];
  for (let k = 0; k < 5 && pool.length > 0; k++) {
    const idx = (seed + k * 13) % pool.length;
    picked.push(pool.splice(idx, 1)[0]);
  }
  quizDeck = picked;
  quizIndex = 0;
  quizScore = 0;
  quizAttempted = 0;
  quizStreak = 0;
  quizSeconds = 0;
  quizModeBadge.textContent = `📅 DAILY CHALLENGE · ${today}`;
  showQuizSubView('runner');
  startQuizTimer(false);
  loadOsceStation();
}

function startSpeedTrial() {
  quizRunType = 'speed';
  quizDeck = MEDICAL_EXAM_60.filter((q) => q.type === 'sba');
  for (let i = quizDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [quizDeck[i], quizDeck[j]] = [quizDeck[j], quizDeck[i]];
  }
  quizIndex = 0;
  quizScore = 0;
  quizAttempted = 0;
  quizStreak = 0;
  quizCountdown = 60;
  quizModeBadge.textContent = '⚡ 60-SECOND SPEED TIME TRIAL';
  showQuizSubView('runner');
  startQuizTimer(true);
  loadOsceStation();
}

function updateQuizScoreLine() {
  const pct = quizAttempted > 0 ? Math.round((quizScore / (quizAttempted * 10)) * 100) : 0;
  quizScoreEl.textContent = `Score: ${quizScore} (${pct}%) · Streak: ${quizStreak} 🔥`;
}

function startQuizTimer(isCountdown = false) {
  stopQuizTimer();
  if (isCountdown) {
    quizTimerEl.textContent = `⚡ ${quizCountdown}s left`;
    quizTimerHandle = setInterval(() => {
      quizCountdown -= 1;
      quizTimerEl.textContent = `⚡ ${Math.max(0, quizCountdown)}s left`;
      if (quizCountdown <= 0) {
        stopQuizTimer();
        quizAnswered = true;
        if (quizScore > (studyProg.bestSpeed || 0)) {
          studyProg.bestSpeed = quizScore;
          saveProgress();
        }
        quizOptionsEl.querySelectorAll('[data-qopt]').forEach((b) => (b.disabled = true));
        quizFeedback.className = 'quiz-feedback ok';
        quizFeedback.innerHTML = `⏱️ <strong>Time's Up!</strong> Final 60s Score: <strong>${quizScore} pts</strong> (Best: ${studyProg.bestSpeed} pts). Click <strong>⚡ 60s Trial</strong> to beat your record!`;
      }
    }, 1000);
  } else {
    quizTimerEl.textContent = '⏱ 00:00';
    quizTimerHandle = setInterval(() => {
      quizSeconds += 1;
      const mm = String(Math.floor(quizSeconds / 60)).padStart(2, '0');
      const ss = String(quizSeconds % 60).padStart(2, '0');
      quizTimerEl.textContent = `⏱ ${mm}:${ss}`;
    }, 1000);
  }
}

function stopQuizTimer() {
  if (quizTimerHandle) {
    clearInterval(quizTimerHandle);
    quizTimerHandle = null;
  }
}

function rebuildQuizDeck(filter = quizFilter, doShuffle = false) {
  quizRunType = 'all';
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
  quizModeBadge.textContent = `OXBRIDGE · USMLE EXAM (${quizDeck.length} Qs)`;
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
    awardMastery(q.id, 10);
    quizFeedback.className = 'quiz-feedback ok';
    quizFeedback.innerHTML = `✅ <strong>Correct (+XP)!</strong> ${q.explanation}`;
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
    awardMastery(q.id, 15);
    updateQuizScoreLine();
    quizFeedback.className = 'quiz-feedback ok';
    quizFeedback.innerHTML = `✅ <strong>Correct (+XP)! ${target.name}</strong> (<em>${target.latin}</em>). ${q.explanation}`;
    engine.selectOrgan(q.targetId, null, true);
  } else {
    quizStreak = 0;
    updateQuizScoreLine();
    quizFeedback.className = 'quiz-feedback err';
    quizFeedback.innerHTML = `❌ You clicked <strong>${clicked ? clicked.name : 'another organ'}</strong>. Rotate 360° or tap 💡 Hint!`;
  }
}

document.getElementById('quizTabPathBtn').addEventListener('click', () => showQuizSubView('path'));
document.getElementById('quizBackPathBtn').addEventListener('click', () => showQuizSubView('path'));
document.getElementById('quizTabDailyBtn').addEventListener('click', startDailyChallenge);
document.getElementById('quizTabSpeedBtn').addEventListener('click', startSpeedTrial);
document.getElementById('quizTabAllBtn').addEventListener('click', () => {
  quizRunType = 'all';
  quizScore = 0;
  quizAttempted = 0;
  quizStreak = 0;
  quizSeconds = 0;
  showQuizSubView('runner');
  startQuizTimer(false);
  rebuildQuizDeck('all', false);
});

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
  if (quickStudyCard) quickStudyCard.classList.add('hidden');
  document.querySelectorAll('.mode-btn').forEach((b) =>
    b.classList.toggle('active', b.dataset.mode === newMode || (newMode === 'surgical' && b.dataset.mode === 'male_urology'))
  );
  hoverTooltip.style.display = 'none';
  stepBanner.classList.toggle('active', false);
  atlasFloatBar.classList.toggle('hidden', newMode !== 'atlas');

  if (newMode !== 'atlas') {
    if (compareState.active) {
      compareState.active = false;
      compareToggleBtn.classList.remove('active');
      engine.atlasMod.setCompare(null, null);
    }
    if (xrayStudioActive) {
      xrayStudioActive = false;
      if (viewXrayBtn) viewXrayBtn.classList.remove('active');
      engine.atlasMod.setXray(false);
      engine.atlasMod.setCinematicVrt(false);
      xrayBtn.classList.remove('active');
      view3dBtn.classList.add('active');
      radiologyViewer.setVisible(false);
    }
    if (reopenPacsBtn) reopenPacsBtn.classList.add('hidden');
    document.body.classList.remove('radiology-dark-bg');
    if (sliceViewActive) {
      sliceViewActive = false;
      view3dBtn.classList.add('active');
      viewSliceBtn.classList.remove('active');
      ['axial', 'sagittal', 'coronal'].forEach((ax) => engine.atlasMod.setSlice(ax, false, engine.atlasMod.state.slicePos[ax]));
      engine.atlasMod.setCtContrast(false);
      bottomDock.classList.remove('atlas-slice-dock');
      radiologyViewer.setVisible(false);
    }
  }

  if (newMode !== 'surgical') {
    surgicalState.videoOpen = false;
    surgicalVideo.setVisible(false);
  } else {
    surgicalState.videoOpen = false;
    surgicalVideo.setVisible(false);
    engine.surgicalMod.setParams({ method: surgicalState.method, stage: surgicalState.stage });
  }

  if (newMode !== 'quiz') stopQuizTimer();
  if (newMode !== 'blood') stethoscope.stop();

  const isMaleUrology = newMode === 'male_urology';
  document.body.classList.toggle('male-urology-active', isMaleUrology);
  if (maleUrologyShell) maleUrologyShell.classList.toggle('hidden', !isMaleUrology);
  engine.setPaused(isMaleUrology);

  if (isMaleUrology) {
    leftPanel.classList.add('hidden');
    reopenLeftBtn.classList.add('hidden');
    rightPanel.classList.add('hidden');
    reopenRightBtn.classList.add('hidden');
    quizBanner.classList.remove('active');
    bottomDock.classList.add('hidden');
    if (!maleUrologyLoaded && maleUrologyFrame) {
      maleUrologyLoaded = true;
      const th = isDark ? 'dark' : 'light';
      maleUrologyFrame.src = `./male-anatomy/index.html?v=28&embed=1&theme=${th}&mode=${encodeURIComponent(maleUrologyTargetTab)}`;
    } else {
      postToMaleUrology({ type: 'anatolab-theme', dark: isDark });
      postToMaleUrology({ type: 'anatolab-male-active', active: true });
      if (maleUrologyTargetTab) postToMaleUrology({ type: 'anatolab-male-mode', mode: maleUrologyTargetTab });
    }
    return;
  } else if (maleUrologyLoaded) {
    postToMaleUrology({ type: 'anatolab-male-active', active: false });
  }

  engine.setMode(newMode);

  leftPanel.classList.toggle('hidden', newMode !== 'atlas');
  reopenLeftBtn.classList.toggle('hidden', newMode !== 'atlas' || !leftPanel.classList.contains('collapsed'));
  rightPanel.classList.toggle('hidden', newMode === 'quiz');
  reopenRightBtn.classList.toggle('hidden', newMode === 'quiz' || !rightPanel.classList.contains('collapsed'));
  quizBanner.classList.toggle('active', newMode === 'quiz');

  if (newMode === 'atlas') renderAtlasInspector(engine.selectedOrganId, engine.selectedSubmeshName);
  else if (newMode === 'skeleton') {
    engine.boneMod.setParams({ subMode: boneState.subMode, showOutline: boneState.showOutline });
    renderBoneSkeletonGuide();
  }
  else if (newMode === 'nervous') {
    engine.nervousMod.setParams({
      subMode: nervousState.subMode,
      glassCortex: nervousState.glassCortex,
      demyelinated: nervousState.demyelinated,
      playing: nervousState.playing,
    });
    renderNervousGuide();
  }
  else if (newMode === 'surgical') renderSurgicalCircumcisionGuide();
  else if (newMode === 'skin_hand') {
    if (skinHandState.subMode === 'embryology') {
      engine.setSkinHandView('embryology');
      engine.embryoMod.setParams({ week: skinHandState.embryoWeek, playing: skinHandState.embryoPlaying });
    } else if (skinHandState.subMode === 'spermatogenesis') {
      engine.setSkinHandView('spermatogenesis');
      engine.spermMod.setParams({ focus: skinHandState.spermFocus, playing: skinHandState.spermPlaying });
    } else if (skinHandState.subMode === 'nail_3d' || skinHandState.subMode === 'hair_3d') {
      engine.setSkinHandView('nail_hair');
      engine.nailHairMod.setParams({ subMode: skinHandState.subMode, nailDigit: skinHandState.nailDigit, nailExploded: skinHandState.nailExploded, hairDamaged: skinHandState.hairDamaged, hairGoosebumps: skinHandState.hairGoosebumps });
    } else {
      engine.setSkinHandView('default');
      engine.skinHandMod.setParams({ subMode: skinHandState.subMode, maleCircumcised: skinHandState.maleCircumcised, showMuscles: skinHandState.showMuscles });
    }
    renderSkinHandGuide();
  }
  else if (newMode === 'blood') renderBloodGuide();
  else if (newMode === 'physio') {
    engine.setPhysioSub(physioState.sub);
    if (physioState.sub === 'digestive') {
      engine.digestMod.setParams({
        subMode: physioState.digestSub,
        playing: physioState.digestPlaying,
        celiacAtrophy: physioState.celiacAtrophy,
        cckMeal: physioState.cckMeal,
        renalMode: physioState.renalMode,
      });
    } else if (physioState.sub === 'endo_immune') {
      engine.endoImmMod.setParams({
        subMode: physioState.endoImmSub,
        endocrineMode: physioState.endocrineMode,
        immuneMode: physioState.immuneMode,
      });
    }
    renderPhysioGuide();
  }
  else if (newMode === 'quiz') {
    showQuizSubView('path');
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
