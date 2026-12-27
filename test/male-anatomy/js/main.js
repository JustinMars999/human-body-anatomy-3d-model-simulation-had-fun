import { MaleAnatomyEngine } from './engine/MaleAnatomyEngine.js?v=26';
import {
  STRUCTURE_DICT,
  CIRCUMCISION_STYLES,
  CIRCUMCISION_CLINICAL_OVERVIEW,
  PROFESSOR_CLASS_STAGES,
  COMPARISON_TABLE,
  SCROTAL_LAYERS,
  PHIMOSIS_GRADES,
  WHO_METHODS,
  OSCE_QUIZ,
  PRACTICAL_3D_OSCE,
  HEMODYNAMICS_LAYERS,
  HEMODYNAMICS_PHASES,
  TANNER_STAGES,
} from './data/clinicalData.js?v=24';
import { renderHistologyCard } from './data/histologySvg.js?v=20';

const viewport = document.getElementById('viewport');
const hoverTooltip = document.getElementById('hoverTooltip');
const loadPill = document.getElementById('loadPill');
const loadText = document.getElementById('loadText');
const leftPanel = document.getElementById('leftPanel');
const rightPanel = document.getElementById('rightPanel');
const leftPanelTitle = document.getElementById('leftPanelTitle');
const leftPanelBody = document.getElementById('leftPanelBody');
const rightPanelTitle = document.getElementById('rightPanelTitle');
const rightPanelBody = document.getElementById('rightPanelBody');
const bottomDock = document.getElementById('bottomDock');
const classDock = document.getElementById('classDock');
const startClassBtn = document.getElementById('startClassBtn');
const reopenLeftBtn = document.getElementById('reopenLeftBtn');
const reopenRightBtn = document.getElementById('reopenRightBtn');

let currentMode = 'pelvis';
let selectedStructKey = 'glans';
let quizSubMode = 'sba'; // 'sba' | 'practical'
let quizIdx = 0;
let quizScore = 0;
let quizAnswered = new Map();
let practicalIdx = 0;
let practicalScore = 0;
let practicalAnswered = new Map();
let practicalHintShown = false;
let classActive = false;
let classStageIdx = 0;
let classVoiceOn = false;

// Dynamically keep sidebars & floating pills cleanly BELOW the topbar at every viewport width!
const topbarEl = document.querySelector('.topbar');
function syncTopbarOffset() {
  if (!topbarEl) return;
  const rect = topbarEl.getBoundingClientRect();
  document.documentElement.style.setProperty('--topbar-offset', `${Math.ceil(rect.bottom + 10)}px`);
}
if (topbarEl && typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(syncTopbarOffset).observe(topbarEl);
}
window.addEventListener('resize', syncTopbarOffset);
syncTopbarOffset();

// Hover Tooltip Listener (strictly suppressed when pointer is over side panels or topbar!)
let pointerOverUi = false;
[leftPanel, rightPanel, topbarEl, bottomDock, classDock].forEach((el) => {
  if (!el) return;
  el.addEventListener('pointerenter', () => {
    pointerOverUi = true;
    hoverTooltip.classList.remove('visible');
  });
  el.addEventListener('pointerleave', () => {
    pointerOverUi = false;
  });
});

window.addEventListener('male-atlas-hover', (e) => {
  const d = e.detail;
  if (!d || pointerOverUi) {
    hoverTooltip.classList.remove('visible');
    return;
  }
  const info = d.key && STRUCTURE_DICT[d.key] ? STRUCTURE_DICT[d.key] : null;
  if (info) {
    hoverTooltip.innerHTML = `
      <div class="hover-tooltip-title">${d.title}</div>
      <div class="latin-tag">${info.latin}</div>
      <div class="hover-tooltip-meta"><strong>Tissue:</strong> ${info.tissueType}</div>
      <div class="hover-tooltip-meta"><strong>Cells:</strong> ${info.keyCells}</div>
      <div class="hover-tooltip-meta"><strong>Function:</strong> ${info.function}</div>
    `;
  } else {
    hoverTooltip.innerHTML = `<div class="hover-tooltip-title">${d.title}</div><div class="hover-tooltip-body">${d.body || 'Click to inspect histology, cells & clinical pearls.'}</div>`;
  }
  const tw = hoverTooltip.offsetWidth || 310;
  const th = hoverTooltip.offsetHeight || 150;
  const left = Math.max(10, Math.min(window.innerWidth - tw - 12, d.x + 14));
  const top = Math.max(10, Math.min(window.innerHeight - th - 12, d.y + 14));
  hoverTooltip.style.left = `${left}px`;
  hoverTooltip.style.top = `${top}px`;
  hoverTooltip.classList.add('visible');
});

const engine = new MaleAnatomyEngine(viewport, {
  onLoadStatus(msg, busy) {
    loadText.textContent = msg;
    if (busy) {
      loadPill.classList.remove('hidden');
    } else {
      setTimeout(() => loadPill.classList.add('hidden'), 1200);
    }
  },
  onSelectStructure(key, clickedLabel = '') {
    if (currentMode === 'quiz' && quizSubMode === 'practical') {
      const station = PRACTICAL_3D_OSCE[practicalIdx];
      if (!station || practicalAnswered.has(practicalIdx)) return;
      const keyMatch = station.acceptKeys.includes(key);
      const labelMatch = !station.matchText || clickedLabel.toLowerCase().includes(station.matchText.toLowerCase()) || keyMatch;
      const isCorrect = keyMatch && labelMatch;
      if (isCorrect) practicalScore++;
      practicalAnswered.set(practicalIdx, {
        correct: isCorrect,
        clickedLabel: clickedLabel || (STRUCTURE_DICT[key]?.title || key),
      });
      renderLeftPanel();
      renderRightPanel();
      return;
    }
    if (currentMode === 'tanner' && typeof key === 'string' && key.startsWith('tanner_g')) {
      const stNum = Number(key.replace('tanner_g', ''));
      if (stNum >= 1 && stNum <= 5) {
        engine.modules.tanner.setStage(stNum);
        renderLeftPanel();
        renderRightPanel();
      }
      return;
    }
    if (!STRUCTURE_DICT[key]) return;
    selectedStructKey = key;
    if (currentMode === 'pelvis' || currentMode === 'compare' || currentMode === 'layers' || currentMode === 'hemodynamics') {
      renderRightPanel();
    }
  },
  onWhoAutoStage() {
    if (currentMode === 'methods') {
      renderLeftPanel();
      renderRightPanel();
    }
  },
  onHemodynamicsTick(val) {
    if (currentMode === 'hemodynamics') {
      updateHemodynamicsTelemetryDom(val);
    }
  },
});

function getHemodynamicsPhase(t) {
  return HEMODYNAMICS_PHASES.find((p) => t >= p.min && t <= p.max) || HEMODYNAMICS_PHASES[0];
}

function updateHemodynamicsTelemetryDom(val) {
  const pct = Math.round(val * 100);
  const sl = document.getElementById('hemoSlider');
  const valEl = document.getElementById('hemoVal');
  if (sl && Math.abs(Number(sl.value) - val) > 0.005) sl.value = val.toFixed(2);
  if (valEl) valEl.textContent = `${pct}%`;

  const ph = getHemodynamicsPhase(val);
  const pTitle = document.getElementById('hemoPhaseTitle');
  const pMmhg = document.getElementById('hemoMmhg');
  const pInflow = document.getElementById('hemoInflow');
  const pVeins = document.getElementById('hemoVeins');
  const pPath = document.getElementById('hemoPathway');
  const pSum = document.getElementById('hemoSummary');
  const mmhgLive = Math.round(12 + val * 94);
  if (pTitle) pTitle.textContent = ph.phase;
  if (pMmhg) pMmhg.textContent = `${mmhgLive} mmHg (${ph.pressure})`;
  if (pInflow) pInflow.textContent = ph.inflow;
  if (pVeins) pVeins.textContent = ph.veins;
  if (pPath) pPath.textContent = ph.pathway;
  if (pSum) pSum.textContent = ph.summary;
}

// ============================================================================
// HELPER: RENDER STRUCTURE INSPECTOR CARD
// ============================================================================
function renderStructInspectorCard(key) {
  const info = STRUCTURE_DICT[key] || STRUCTURE_DICT.glans;
  return `
    <div class="info-card">
      <div class="badge-row">
        <span class="badge">${info.source}</span>
      </div>
      <h3>${info.title}</h3>
      <div class="latin-tag">${info.latin}</div>
      <div class="histo-grid">
        <div class="histo-row"><strong>🔬 Tissue Type:</strong> ${info.tissueType}</div>
        <div class="histo-row"><strong>🧬 Key Cells:</strong> ${info.keyCells}</div>
        <div class="histo-row"><strong>⚙️ Function:</strong> ${info.function}</div>
      </div>
      <p>${info.summary}</p>
      <h4>Surgical &amp; Clinical Landmarks</h4>
      <ul>${info.landmarks.map((l) => `<li>${l}</li>`).join('')}</ul>
    </div>
    ${renderHistologyCard(key)}
    <div class="info-card amber">
      <h4>💡 High-Yield Clinical Pearl</h4>
      <p>${info.pearl}</p>
    </div>
  `;
}

function loadPracticalStation(idx) {
  practicalIdx = Math.max(0, Math.min(PRACTICAL_3D_OSCE.length - 1, idx));
  practicalHintShown = false;
  const station = PRACTICAL_3D_OSCE[practicalIdx];
  const mod = engine.setQuizScene(station.scene, false);
  if (station.scene === 'compare' && mod?.setViewMode) {
    mod.setViewMode(station.subView || 'frenulum_exam');
    if (station.subView === 'frenulum_exam') {
      mod.setFrenulumCondition('normal');
      mod.setVentralTent(0.85);
      engine.flyTo(mod.presets.frenulum_close.pos, mod.presets.frenulum_close.target, 0.5);
    }
  } else if (station.camera) {
    engine.flyTo(station.camera.pos, station.camera.target, 0.5);
  } else if (mod?.defaultCamera) {
    engine.flyTo(mod.defaultCamera.pos, mod.defaultCamera.target, 0.5);
  }
  renderLeftPanel();
  renderRightPanel();
}

// ============================================================================
// RENDER LEFT PANEL (MODE-SPECIFIC 3D CONTROLS)
// ============================================================================
function renderLeftPanel() {
  if (currentMode === 'pelvis') {
    const mod = engine.modules.pelvis;
    const st = mod.state;
    leftPanelTitle.textContent = 'Full 3D Pelvis Dissection';

    const layerDefs = [
      { key: 'pelvis', name: 'Bony Pelvis (NIH CT)', color: '#94a3b8' },
      { key: 'bodyContour', name: 'Pelvic Body Contour (NIH CT)', color: '#d9b39c' },
      { key: 'viscera', name: 'Bladder, Prostate & Rectum', color: '#e11d48' },
      { key: 'skin', name: 'External Skin & Scrotum', color: '#d9a184' },
      { key: 'erectile', name: 'Corpora Cavernosa & Spongiosum', color: '#be123c' },
      { key: 'gonads', name: 'Testes, Epididymis & Vas', color: '#0f766e' },
      { key: 'vascular', name: 'Arteries, Pampiniform & NVB', color: '#2563eb' },
      { key: 'muscles', name: 'Perineal Muscles & Body', color: '#b91c1c' },
    ];

    leftPanelBody.innerHTML = `
      <div class="section-label">Prepuce Anatomical State</div>
      <div class="seg-switch">
        <button class="chip-btn ${!st.circumcised ? 'active' : ''}" id="pelvisIntactBtn">Uncircumcised</button>
        <button class="chip-btn ${st.circumcised ? 'active' : ''}" id="pelvisCircBtn">Circumcised</button>
      </div>

      ${
        !st.circumcised
          ? `<div class="slider-card">
              <div class="slider-top"><span>Foreskin Retraction</span><span class="slider-val" id="pRetVal">${Math.round(st.retraction * 100)}%</span></div>
              <div class="slider-row"><span>Covered</span><input type="range" id="pRetSlider" min="0" max="1" step="0.02" value="${st.retraction}"/><span>Retracted</span></div>
            </div>`
          : ''
      }

      <div class="section-label">Dissection &amp; 360° Controls</div>
      <div class="slider-card">
        <div class="slider-top"><span>Explode Anatomical Layers</span><span class="slider-val" id="pExpVal">${Math.round(st.explode * 100)}%</span></div>
        <div class="slider-row"><span>0%</span><input type="range" id="pExpSlider" min="0" max="1" step="0.02" value="${st.explode}"/><span>100%</span></div>
      </div>
      <div class="slider-card">
        <div class="slider-top"><span>360° Turntable Rotation</span><span class="slider-val" id="turnVal">0°</span></div>
        <div class="slider-row"><span>0°</span><input type="range" id="turnSlider" min="0" max="360" step="1" value="0"/><span>360°</span></div>
      </div>

      <div class="section-label">3D Slicing Planes (CT Cross-Section)</div>
      <div class="slider-card">
        <div class="slider-top">
          <label><input type="checkbox" id="sagChk" ${st.sliceSagittal ? 'checked' : ''}/> Sagittal Cutaway</label>
          <span class="slider-val">${st.sliceSagVal.toFixed(2)}</span>
        </div>
        <input type="range" id="sagRng" min="-0.45" max="0.45" step="0.02" value="${st.sliceSagVal}" />
      </div>
      <div class="slider-card">
        <div class="slider-top">
          <label><input type="checkbox" id="axChk" ${st.sliceAxial ? 'checked' : ''}/> Axial Horizontal Slice</label>
          <span class="slider-val">${st.sliceAxialVal.toFixed(2)}</span>
        </div>
        <input type="range" id="axRng" min="-0.9" max="0.9" step="0.02" value="${st.sliceAxialVal}" />
      </div>

      <div class="section-label">Organ Layers (On · Ghost · Off)</div>
      ${layerDefs
        .map(
          (l) => `
          <div class="layer-item">
            <div class="layer-label"><span class="layer-dot" style="background:${l.color}"></span><span>${l.name}</span></div>
            <div class="tri-btns">
              <button class="tri-btn ${st.layerModes[l.key] === 'on' ? 'active' : ''}" data-lk="${l.key}" data-lm="on">On</button>
              <button class="tri-btn ${st.layerModes[l.key] === 'ghost' ? 'active' : ''}" data-lk="${l.key}" data-lm="ghost">Ghost</button>
              <button class="tri-btn ${st.layerModes[l.key] === 'off' ? 'active' : ''}" data-lk="${l.key}" data-lm="off">Off</button>
            </div>
          </div>`
        )
        .join('')}
    `;

    document.getElementById('pelvisIntactBtn').onclick = () => { mod.setCircumcised(false); renderLeftPanel(); };
    document.getElementById('pelvisCircBtn').onclick = () => { mod.setCircumcised(true); renderLeftPanel(); };
    document.getElementById('pRetSlider')?.addEventListener('input', (e) => {
      mod.setRetraction(e.target.value);
      document.getElementById('pRetVal').textContent = `${Math.round(e.target.value * 100)}%`;
    });
    document.getElementById('pExpSlider').addEventListener('input', (e) => {
      mod.setExplode(e.target.value);
      document.getElementById('pExpVal').textContent = `${Math.round(e.target.value * 100)}%`;
    });
    document.getElementById('turnSlider').addEventListener('input', (e) => {
      engine.setTurntableDeg(Number(e.target.value));
      document.getElementById('turnVal').textContent = `${e.target.value}°`;
    });
    const sagChk = document.getElementById('sagChk');
    const sagRng = document.getElementById('sagRng');
    sagChk.onchange = () => mod.setSlice('sagittal', sagChk.checked, Number(sagRng.value));
    sagRng.oninput = () => mod.setSlice('sagittal', sagChk.checked, Number(sagRng.value));
    const axChk = document.getElementById('axChk');
    const axRng = document.getElementById('axRng');
    axChk.onchange = () => mod.setSlice('axial', axChk.checked, Number(axRng.value));
    axRng.oninput = () => mod.setSlice('axial', axChk.checked, Number(axRng.value));

    leftPanelBody.querySelectorAll('.tri-btn').forEach((btn) => {
      btn.onclick = () => {
        mod.setLayerMode(btn.dataset.lk, btn.dataset.lm);
        renderLeftPanel();
      };
    });
  } else if (currentMode === 'compare') {
    const mod = engine.modules.compare;
    const st = mod.state;
    const isExam = st.viewMode === 'frenulum_exam';
    leftPanelTitle.textContent = isExam ? 'Ventral Foreskin & Frenulum' : 'Intact vs. Circumcised Lab';

    leftPanelBody.innerHTML = `
      <div class="section-label">Clinical Examination Mode</div>
      <div class="seg-switch">
        <button class="chip-btn ${!isExam ? 'active' : ''}" id="cmpSideBtn">Side-by-Side</button>
        <button class="chip-btn ${isExam ? 'active' : ''}" id="cmpFrenBtn">🔍 Foreskin &amp; Frenulum</button>
      </div>

      ${
        isExam
          ? `
        <div class="section-label">Clinical Frenulum Assessment</div>
        <div class="seg-switch">
          <button class="chip-btn ${st.frenulumCondition === 'normal' ? 'active' : ''}" id="frenNormBtn">Normal Elastic</button>
          <button class="chip-btn ${st.frenulumCondition === 'breve' ? 'active' : ''}" id="frenBreveBtn">Frenulum Breve</button>
        </div>

        <div class="section-label">Foreskin Retraction &amp; 360° Rotation</div>
        <div class="slider-card">
          <div class="slider-top"><span>Foreskin Retraction / Frenulum Tension</span><span class="slider-val" id="vTentVal">${Math.round(st.ventralTent * 100)}%</span></div>
          <div class="slider-row"><span>Relaxed</span><input type="range" id="vTentSlider" min="0" max="1" step="0.02" value="${st.ventralTent}"/><span>Retracted</span></div>
        </div>
        <div class="slider-card">
          <div class="slider-top"><span>360° Full Orbit Rotation</span><span class="slider-val" id="cTurnVal">0°</span></div>
          <div class="slider-row"><span>0°</span><input type="range" id="cTurnSlider" min="0" max="360" step="1" value="0"/><span>360°</span></div>
        </div>
        ${
          st.frenulumCondition === 'breve'
            ? `<div class="info-card rose">
                <h4>⚠️ Frenulum Breve (Tight Short Frenulum)</h4>
                <p>Shortened ventral frenulum restricts full foreskin retraction, blanches pale under tension, and pulls the distal glans slightly ventrally (chordee sign) with risk of painful micro-tearing.</p>
                <p><strong>NHS / BAUS Pathway:</strong> First-line gentle stretching ± topical steroid; if persistent, minor <strong>Frenuloplasty</strong> (transverse release closed longitudinally) preserves the foreskin and avoids unnecessary full circumcision.</p>
              </div>`
            : `<div class="info-card teal">
                <h4>Ventral Penis &amp; Foreskin Landmarks</h4>
                <ul>
                  <li><strong>Glans of Penis:</strong> Ventral bilateral lobes flanking the midline frenular groove.</li>
                  <li><strong>External Urethral Opening:</strong> Recessed vertical meatal slit at the distal ventral tip.</li>
                  <li><strong>Frenulum:</strong> Elastic midline mucosal tether anchoring inner foreskin below meatus (houses the <strong>Frenular Artery</strong>).</li>
                  <li><strong>Foreskin:</strong> Corrugated retracted cutaneous folds + inner pink mucosal lamina.</li>
                  <li><strong>Bulbospongiosus &amp; Scrotum:</strong> Ventral median raphe overlying corpus spongiosum into bilobed scrotum.</li>
                </ul>
              </div>`
        }
      `
          : `
        <div class="section-label">Left Model: Uncircumcised (Intact)</div>
        <div class="slider-card">
          <div class="slider-top"><span>Prepuce Retraction</span><span class="slider-val" id="cRetVal">${Math.round(st.retraction * 100)}%</span></div>
          <div class="slider-row"><span>Covered</span><input type="range" id="cRetSlider" min="0" max="1" step="0.02" value="${st.retraction}"/><span>Retracted</span></div>
          <div class="chip-grid" style="margin-top:4px">
            <button class="chip-btn" id="ret0Btn">Flaccid Covered</button>
            <button class="chip-btn" id="ret100Btn">Fully Retracted</button>
          </div>
        </div>

        <div class="section-label">Right Model: Circumcision Types (Cuts)</div>
        <div class="seg-switch">
          ${CIRCUMCISION_STYLES.map(
            (s) => `<button class="chip-btn ${st.styleId === s.id ? 'active' : ''}" data-cstyle="${s.id}">${s.name}</button>`
          ).join('')}
        </div>

        <div class="section-label">Surgical Anatomy &amp; Clinical Findings</div>
        <div class="seg-switch">
          <button class="chip-btn ${st.frenulumPreserved ? 'active' : ''}" id="frenKeepBtn">Frenulum Intact</button>
          <button class="chip-btn ${!st.frenulumPreserved ? 'active' : ''}" id="frenRemBtn">Frenulum Ablated</button>
        </div>
        <div class="chip-grid">
          <button class="chip-btn ${st.clinicalVariant === 'normal' ? 'active' : ''}" data-cvar="normal">Normal Healed</button>
          <button class="chip-btn ${st.clinicalVariant === 'meatal_stenosis' ? 'active' : ''}" data-cvar="meatal_stenosis">Meatal Stenosis</button>
          <button class="chip-btn ${st.clinicalVariant === 'prominent_scar' ? 'active' : ''}" data-cvar="prominent_scar">Prominent Scar</button>
        </div>
        <button class="btn ${st.fasciaCutaway ? 'btn-primary' : ''}" id="fasciaCutBtn">
          ${st.fasciaCutaway ? '✓ Dorsal Fascial Window ON' : '+ Show Dorsal Fascia & NVB Cutaway'}
        </button>

        ${
          st.clinicalVariant === 'meatal_stenosis'
            ? `<div class="info-card rose" style="margin-top:4px">
                <h4>⚠️ Meatal Stenosis (Narrowed Pinhole Meatus)</h4>
                <p><strong>3D Findings (Auto-Zoomed on Tip):</strong> Pale fibrotic ventral meatal web + erythematous meatitis rim narrowing the urethral opening to a pinpoint, deflecting the thin urinary stream <strong>upward</strong>.</p>
                <p><strong>Cause:</strong> Post-circumcision diaper meatitis/friction (~2–10%) or BXO (Lichen Sclerosus) scarring.</p>
                <p><strong>NHS / Urology Treatment:</strong> Minor outpatient <strong>Meatotomy / Meatoplasty</strong> if symptomatic (thin/spraying stream or straining).</p>
              </div>`
            : st.clinicalVariant === 'prominent_scar'
              ? `<div class="info-card amber" style="margin-top:4px">
                  <h4>Prominent / Hypertrophic Circumcision Scar</h4>
                  <p><strong>3D Findings:</strong> Raised fibrotic circumferential mucocutaneous scar ridge with healed suture-track marks ("railroad-track" scarring).</p>
                  <p><strong>Prevention:</strong> Fine 4-0/5-0 rapid-absorbing sutures removed/dissolved early, meticulous edge apposition without tension.</p>
                </div>`
              : `<div class="info-card teal" style="margin-top:4px">
                  <h4>Active Style Clinical Notes</h4>
                  ${(() => {
                    const cur = CIRCUMCISION_STYLES.find((x) => x.id === st.styleId);
                    return `<p><strong>${cur.name}</strong> (Mucosal cuff: <strong>${cur.cuffMm}</strong>)</p><p>${cur.clinicalNote}</p><p>${cur.whoContext}</p>`;
                  })()}
                </div>`
        }
      `
      }
    `;

    document.getElementById('cmpSideBtn').onclick = () => {
      mod.setViewMode('side_by_side');
      engine.setShowLabels(engine.showLabels);
      engine.flyTo(mod.presets.anterior.pos, mod.presets.anterior.target, 0.55);
      renderLeftPanel();
    };
    document.getElementById('cmpFrenBtn').onclick = () => {
      mod.setViewMode('frenulum_exam');
      engine.setShowLabels(engine.showLabels);
      engine.flyTo(mod.presets.frenulum_close.pos, mod.presets.frenulum_close.target, 0.55);
      selectedStructKey = 'prepuce';
      renderLeftPanel();
      renderRightPanel();
    };

    if (isExam) {
      document.getElementById('frenNormBtn').onclick = () => { mod.setFrenulumCondition('normal'); renderLeftPanel(); };
      document.getElementById('frenBreveBtn').onclick = () => { mod.setFrenulumCondition('breve'); renderLeftPanel(); };
      document.getElementById('vTentSlider').oninput = (e) => {
        mod.setVentralTent(e.target.value);
        document.getElementById('vTentVal').textContent = `${Math.round(e.target.value * 100)}%`;
      };
      document.getElementById('cTurnSlider').oninput = (e) => {
        engine.setTurntableDeg(Number(e.target.value));
        document.getElementById('cTurnVal').textContent = `${e.target.value}°`;
      };
    } else {
      document.getElementById('cRetSlider').oninput = (e) => {
        mod.setRetraction(e.target.value);
        document.getElementById('cRetVal').textContent = `${Math.round(e.target.value * 100)}%`;
      };
      document.getElementById('ret0Btn').onclick = () => { mod.setRetraction(0); renderLeftPanel(); };
      document.getElementById('ret100Btn').onclick = () => { mod.setRetraction(1); renderLeftPanel(); };
      leftPanelBody.querySelectorAll('[data-cstyle]').forEach((b) => {
        b.onclick = () => { mod.setStyle(b.dataset.cstyle); renderLeftPanel(); };
      });
      document.getElementById('frenKeepBtn').onclick = () => {
        mod.setFrenulumPreserved(true);
        engine.flyTo(mod.presets.ventral.pos, mod.presets.ventral.target, 0.55);
        renderLeftPanel();
      };
      document.getElementById('frenRemBtn').onclick = () => {
        mod.setFrenulumPreserved(false);
        engine.flyTo(mod.presets.ventral.pos, mod.presets.ventral.target, 0.55);
        renderLeftPanel();
      };
      leftPanelBody.querySelectorAll('[data-cvar]').forEach((b) => {
        b.onclick = () => {
          const v = b.dataset.cvar;
          mod.setClinicalVariant(v);
          if (v === 'meatal_stenosis' && mod.presets.meatus_zoom) {
            engine.flyTo(mod.presets.meatus_zoom.pos, mod.presets.meatus_zoom.target, 0.55);
          } else if (v === 'prominent_scar' && mod.presets.circ_zoom) {
            engine.flyTo(mod.presets.circ_zoom.pos, mod.presets.circ_zoom.target, 0.55);
          } else if (v === 'normal' && mod.presets.meatus_zoom) {
            engine.flyTo(mod.presets.circ_zoom.pos, mod.presets.circ_zoom.target, 0.55);
          }
          renderLeftPanel();
        };
      });
      document.getElementById('fasciaCutBtn').onclick = () => { mod.setFasciaCutaway(!st.fasciaCutaway); renderLeftPanel(); };
    }
  } else if (currentMode === 'layers') {
    const mod = engine.modules.layers;
    const st = mod.state;
    leftPanelTitle.textContent = '7-Layer Scrotal Dissection';

    leftPanelBody.innerHTML = `
      <div class="section-label">Surgical Layer Peeler (Superficial → Deep)</div>
      <div class="slider-card">
        <div class="slider-top"><span>Dissection Depth</span><span class="slider-val">Layer ${st.peelDepth} / 7</span></div>
        <div class="slider-row"><span>1 Skin</span><input type="range" id="peelSlider" min="1" max="7" step="1" value="${st.peelDepth}"/><span>7 Testis</span></div>
      </div>

      <div class="section-label">Acute Scrotum &amp; Pathology Simulations</div>
      <div class="seg-switch">
        <button class="chip-btn emergency-btn ${st.torsion ? 'active' : ''}" id="torsionBtn">⚠️ Testicular Torsion</button>
        <button class="chip-btn ${st.orchitis ? 'active' : ''}" id="orchitisBtn">Epididymo-orchitis</button>
      </div>
      <div class="seg-switch" style="margin-top:4px">
        <button class="chip-btn ${st.hydrocele ? 'active' : ''}" id="hydroBtn">Hydrocele Fluid</button>
        <button class="chip-btn ${st.varicocele ? 'active' : ''}" id="variBtn">Varicocele (Left)</button>
      </div>

      <div class="section-label">Tap Any Layer to Jump</div>
      ${SCROTAL_LAYERS.map(
        (l) => `
        <button class="step-item ${st.peelDepth === l.layer ? 'active' : ''}" data-layer="${l.layer}">
          <span class="step-num" style="background:${l.color}; color:#0f172a">${l.layer}</span>
          <div>
            <div class="step-title">${l.name}</div>
            <div class="step-sub">Homologue: ${l.homologue}</div>
          </div>
        </button>`
      ).join('')}
    `;

    document.getElementById('peelSlider').oninput = (e) => {
      mod.setPeelDepth(Number(e.target.value));
      renderLeftPanel();
      renderRightPanel();
    };
    document.getElementById('torsionBtn').onclick = () => { mod.setTorsion(!st.torsion); renderLeftPanel(); renderRightPanel(); };
    document.getElementById('orchitisBtn').onclick = () => { mod.setOrchitis(!st.orchitis); renderLeftPanel(); renderRightPanel(); };
    document.getElementById('hydroBtn').onclick = () => { mod.setHydrocele(!st.hydrocele); renderLeftPanel(); renderRightPanel(); };
    document.getElementById('variBtn').onclick = () => { mod.setVaricocele(!st.varicocele); renderLeftPanel(); renderRightPanel(); };
    leftPanelBody.querySelectorAll('[data-layer]').forEach((b) => {
      b.onclick = () => {
        mod.setPeelDepth(Number(b.dataset.layer));
        renderLeftPanel();
        renderRightPanel();
      };
    });
  } else if (currentMode === 'phimosis') {
    const mod = engine.modules.phimosis;
    const st = mod.state;
    leftPanelTitle.textContent = 'Phimosis & Paraphimosis';

    leftPanelBody.innerHTML = `
      <div class="section-label">Kikiros Retractability Scale (NHS / BAUS)</div>
      ${PHIMOSIS_GRADES.map(
        (g) => `
        <button class="step-item ${g.urgent ? 'urgent' : ''} ${st.gradeId === g.id ? 'active' : ''}" data-grade="${g.id}">
          <span class="step-num">${g.id === 'paraphimosis' ? '!' : g.id === 'bxo' ? 'LS' : g.id.replace('k', '')}</span>
          <div>
            <div class="step-title">${g.grade} · ${g.title}</div>
            <div class="step-sub">${g.category}</div>
          </div>
        </button>`
      ).join('')}
    `;

    leftPanelBody.querySelectorAll('[data-grade]').forEach((b) => {
      b.onclick = () => {
        mod.setGrade(b.dataset.grade);
        renderLeftPanel();
        renderRightPanel();
      };
    });
  } else if (currentMode === 'methods') {
    const mod = engine.modules.methods;
    const st = mod.state;
    const activeM = WHO_METHODS.find((m) => m.id === st.methodId) || WHO_METHODS[0];
    leftPanelTitle.textContent = 'WHO & NHS Surgical Methods';

    leftPanelBody.innerHTML = `
      <div class="section-label">Select Clinical Technique (6 Methods)</div>
      ${WHO_METHODS.map(
        (m) => `
        <button class="step-item ${st.methodId === m.id ? 'active' : ''}" data-who="${m.id}">
          <span class="step-num">${m.name.slice(0, 2)}</span>
          <div>
            <div class="step-title">${m.name.slice(5)}</div>
            <div class="step-sub">${m.org}</div>
          </div>
        </button>`
      ).join('')}

      <div class="section-label">Interactive Surgical Stage (1–5)</div>
      <div class="seg-switch">
        <button class="btn btn-primary" id="whoPlayBtn">${st.playing ? '⏸ Pause Auto-Play' : '▶ Auto-Play Steps'}</button>
        <button class="btn" id="whoNextBtn">Next Stage →</button>
      </div>
      ${activeM.steps
        .map(
          (step, idx) => `
        <button class="step-item ${st.stage === idx ? 'active' : ''}" data-wstage="${idx}">
          <span class="step-num">${idx + 1}</span>
          <div><div class="step-title">${step.title.replace(/^\d+\.\s*/, '')}</div></div>
        </button>`
        )
        .join('')}
    `;

    leftPanelBody.querySelectorAll('[data-who]').forEach((b) => {
      b.onclick = () => { mod.setMethod(b.dataset.who); renderLeftPanel(); renderRightPanel(); };
    });
    leftPanelBody.querySelectorAll('[data-wstage]').forEach((b) => {
      b.onclick = () => { mod.setPlaying(false); mod.setStage(Number(b.dataset.wstage)); renderLeftPanel(); renderRightPanel(); };
    });
    document.getElementById('whoPlayBtn').onclick = () => { mod.setPlaying(!st.playing); renderLeftPanel(); };
    document.getElementById('whoNextBtn').onclick = () => { mod.setPlaying(false); mod.setStage((st.stage + 1) % 5); renderLeftPanel(); renderRightPanel(); };
  } else if (currentMode === 'hemodynamics') {
    const mod = engine.modules.hemodynamics;
    const st = mod.state;
    leftPanelTitle.textContent = 'Vascular Hemodynamics Lab';

    leftPanelBody.innerHTML = `
      <div class="section-label">Anatomical Dissection Plane (3 Views)</div>
      <div class="chip-grid">
        <button class="chip-btn ${st.viewMode === 'axial' ? 'active' : ''}" data-hview="axial">🔬 Axial Cross-Section</button>
        <button class="chip-btn ${st.viewMode === 'sagittal' ? 'active' : ''}" data-hview="sagittal">🔪 Longitudinal Split</button>
        <button class="chip-btn ${st.viewMode === 'whole' ? 'active' : ''}" data-hview="whole">🧍 Whole 3D Model</button>
      </div>

      <div class="section-label">Cutaneous Mobility Comparison</div>
      <div class="seg-switch">
        <button class="chip-btn ${st.anatomyMode === 'intact' ? 'active' : ''}" id="hemoIntactBtn">Uncircumcised</button>
        <button class="chip-btn ${st.anatomyMode === 'circumcised' ? 'active' : ''}" id="hemoCircBtn">Circumcised</button>
      </div>

      <div class="section-label">Vascular Filling &amp; Veno-Occlusion Cycle</div>
      <div class="slider-card">
        <div class="slider-top"><span>Sinusoidal Engorgement</span><span class="slider-val" id="hemoVal">${Math.round(st.tumescence * 100)}%</span></div>
        <div class="slider-row"><span>Flaccid</span><input type="range" id="hemoSlider" min="0" max="1" step="0.02" value="${st.tumescence}"/><span>Rigid Lock</span></div>
        <div class="seg-switch" style="margin-top:6px">
          <button class="btn btn-primary" id="hemoPlayBtn">${st.playing ? '⏸ Pause Cycle' : '▶ Auto-Play Blood Flow'}</button>
          <button class="btn" id="hemoLockBtn">${st.tumescence > 0.8 ? 'Reset Flaccid' : 'Jump to Lock'}</button>
        </div>
      </div>

      <div class="section-label">Highlight Cross-Section Layer (Tap to Inspect)</div>
      <div class="chip-grid">
        <button class="chip-btn ${st.highlightLayer === 'none' ? 'active' : ''}" data-hlayer="none">All Layers</button>
        ${HEMODYNAMICS_LAYERS.map(
          (l) => `<button class="chip-btn ${st.highlightLayer === l.key ? 'active' : ''}" data-hlayer="${l.key}">${l.name}</button>`
        ).join('')}
      </div>

      <div class="info-card teal" style="margin-top:4px">
        <h4>Why Rigid Without Bone?</h4>
        <p><strong>Hydraulic Veno-Occlusive Lock:</strong> Parasympathetic <strong>NO → cGMP</strong> dilates Cavernosal &amp; Helicinal arteries. Blood floods the honeycomb sinusoids, physically compressing Subtunical Emissary Veins flat against the rigid white <strong>Tunica Albuginea</strong>!</p>
      </div>
    `;

    leftPanelBody.querySelectorAll('[data-hview]').forEach((b) => {
      b.onclick = () => {
        const vm = b.dataset.hview;
        mod.setViewMode(vm);
        engine.setShowLabels(engine.showLabels);
        const preset =
          vm === 'axial'
            ? mod.presets.axial_peel
            : vm === 'sagittal'
              ? mod.presets.sagittal_split
              : mod.presets.whole_side;
        if (preset) engine.flyTo(preset.pos, preset.target, 0.55);
        renderLeftPanel();
        renderRightPanel();
      };
    });
    document.getElementById('hemoIntactBtn').onclick = () => { mod.setAnatomyMode('intact'); renderLeftPanel(); renderRightPanel(); };
    document.getElementById('hemoCircBtn').onclick = () => { mod.setAnatomyMode('circumcised'); renderLeftPanel(); renderRightPanel(); };
    document.getElementById('hemoSlider').oninput = (e) => {
      mod.setPlaying(false);
      const v = Number(e.target.value);
      mod.setTumescence(v);
      updateHemodynamicsTelemetryDom(v);
    };
    document.getElementById('hemoPlayBtn').onclick = () => { mod.setPlaying(!st.playing); renderLeftPanel(); };
    document.getElementById('hemoLockBtn').onclick = () => {
      mod.setPlaying(false);
      const next = st.tumescence > 0.8 ? 0.0 : 0.96;
      mod.setTumescence(next);
      renderLeftPanel();
      updateHemodynamicsTelemetryDom(next);
    };
    leftPanelBody.querySelectorAll('[data-hlayer]').forEach((b) => {
      b.onclick = () => {
        mod.setHighlightLayer(b.dataset.hlayer);
        if (b.dataset.hlayer !== 'none' && st.viewMode !== 'axial') {
          mod.setViewMode('axial');
          engine.flyTo(mod.presets.axial_front.pos, mod.presets.axial_front.target, 0.5);
        }
        renderLeftPanel();
        renderRightPanel();
      };
    });
  } else if (currentMode === 'tanner') {
    const mod = engine.modules.tanner;
    const st = mod.state;
    leftPanelTitle.textContent = 'Tanner Scale & Orchidometer';

    leftPanelBody.innerHTML = `
      <div class="section-label">Marshall &amp; Tanner SMR Stages (G1–G5)</div>
      <div class="slider-card">
        <div class="slider-top"><span>Selected Maturity Stage</span><span class="slider-val">Stage G${st.tannerStage} / P${st.tannerStage}</span></div>
        <div class="slider-row"><span>G1</span><input type="range" id="tannerSlider" min="1" max="5" step="1" value="${st.tannerStage}"/><span>G5</span></div>
      </div>

      <div class="section-label">Tap Any Stage (or Click 3D Prader Beads)</div>
      ${TANNER_STAGES.map(
        (t) => `
        <button class="step-item ${st.tannerStage === t.stage ? 'active' : ''}" data-tstage="${t.stage}">
          <span class="step-num">${t.stage}</span>
          <div>
            <div class="step-title">${t.code} · ${t.volume.split('(')[0].trim()}</div>
            <div class="step-sub">${t.age}</div>
          </div>
        </button>`
      ).join('')}

      <div class="info-card teal" style="margin-top:4px">
        <h4>Prader Orchidometer Clinical Key</h4>
        <ul>
          <li><strong>1–3 mL (Yellow):</strong> Pre-pubertal (Tanner G1).</li>
          <li><strong>≥ 4 mL (Orange):</strong> <strong>Gold-standard onset of true central male puberty (G2)!</strong></li>
          <li><strong>15–25 mL (Blue/Teal):</strong> Mature adult testicular volume (G5).</li>
        </ul>
      </div>
    `;

    document.getElementById('tannerSlider').oninput = (e) => {
      mod.setStage(Number(e.target.value));
      renderLeftPanel();
      renderRightPanel();
    };
    leftPanelBody.querySelectorAll('[data-tstage]').forEach((b) => {
      b.onclick = () => {
        mod.setStage(Number(b.dataset.tstage));
        renderLeftPanel();
        renderRightPanel();
      };
    });
  } else if (currentMode === 'quiz') {
    leftPanelTitle.textContent = 'Doctor / OSCE Exam Tracker';
    const isPract = quizSubMode === 'practical';
    leftPanelBody.innerHTML = `
      <div class="section-label">OSCE Exam Format</div>
      <div class="seg-switch">
        <button class="chip-btn ${!isPract ? 'active' : ''}" id="qModeSbaBtn">📝 Clinical SBA (15)</button>
        <button class="chip-btn ${isPract ? 'active' : ''}" id="qModePractBtn">🎯 3D Pin Exam (8)</button>
      </div>
      ${
        isPract
          ? `
        <div class="info-card teal">
          <h3>3D Click-to-Identify Practical</h3>
          <p>True OSCE anatomy spotter: 3D labels are hidden. Read the clinical prompt and <strong>click directly on the 3D structure</strong> to answer!</p>
          <p><strong>Progress:</strong> ${practicalAnswered.size} / ${PRACTICAL_3D_OSCE.length} answered</p>
          <p><strong>Score:</strong> ${practicalScore} / ${practicalAnswered.size || 0}</p>
        </div>
        <button class="btn btn-primary" id="resetPractBtn">↻ Restart 3D Pin Exam</button>
        <div class="section-label">Jump to 3D Station</div>
        <div class="chip-grid">
          ${PRACTICAL_3D_OSCE.map((_, i) => {
            const ans = practicalAnswered.get(i);
            const cls = i === practicalIdx ? 'active' : '';
            const mark = ans === undefined ? '' : ans.correct ? ' ✓' : ' ✗';
            return `<button class="chip-btn ${cls}" data-pjump="${i}">P${i + 1}${mark}</button>`;
          }).join('')}
        </div>
      `
          : `
        <div class="info-card teal">
          <h3>Male Urology &amp; Anatomy OSCE</h3>
          <p>15 clinical Single-Best-Answer (SBA) stations aligned with <strong>NHS</strong>, <strong>BAUS</strong>, <strong>WHO VMMC</strong> &amp; <strong>MRCS</strong> curricula.</p>
          <p><strong>Progress:</strong> ${quizAnswered.size} / ${OSCE_QUIZ.length} answered</p>
          <p><strong>Score:</strong> ${quizScore} / ${quizAnswered.size || 0}</p>
        </div>
        <button class="btn btn-primary" id="resetQuizBtn">↻ Restart All 15 Stations</button>
        <div class="section-label">Jump to Station</div>
        <div class="chip-grid">
          ${OSCE_QUIZ.map((_, i) => {
            const ans = quizAnswered.get(i);
            const cls = i === quizIdx ? 'active' : '';
            const mark = ans === undefined ? '' : ans.correct ? ' ✓' : ' ✗';
            return `<button class="chip-btn ${cls}" data-qjump="${i}">Q${i + 1}${mark}</button>`;
          }).join('')}
        </div>
      `
      }
    `;
    document.getElementById('qModeSbaBtn').onclick = () => {
      quizSubMode = 'sba';
      engine.setQuizScene('pelvis', engine.showLabels);
      renderLeftPanel();
      renderRightPanel();
    };
    document.getElementById('qModePractBtn').onclick = () => {
      quizSubMode = 'practical';
      loadPracticalStation(practicalIdx);
    };
    if (isPract) {
      document.getElementById('resetPractBtn').onclick = () => {
        practicalIdx = 0;
        practicalScore = 0;
        practicalAnswered.clear();
        loadPracticalStation(0);
      };
      leftPanelBody.querySelectorAll('[data-pjump]').forEach((b) => {
        b.onclick = () => loadPracticalStation(Number(b.dataset.pjump));
      });
    } else {
      document.getElementById('resetQuizBtn').onclick = () => {
        quizIdx = 0;
        quizScore = 0;
        quizAnswered.clear();
        renderLeftPanel();
        renderRightPanel();
      };
      leftPanelBody.querySelectorAll('[data-qjump]').forEach((b) => {
        b.onclick = () => { quizIdx = Number(b.dataset.qjump); renderLeftPanel(); renderRightPanel(); };
      });
    }
  }
}

// ============================================================================
// RENDER RIGHT PANEL (CLINICAL REFERENCE, NHS/WHO GUIDELINES & OSCE QUIZ)
// ============================================================================
function renderRightPanel() {
  if (currentMode === 'pelvis') {
    rightPanelTitle.textContent = '📋 Clinical Anatomy Inspector';
    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge nhs">NHS / BAUS Aligned</span>
        <span class="badge who">WHO Reference</span>
        <span class="badge">NIH Visible Human CT</span>
      </div>
      ${renderStructInspectorCard(selectedStructKey)}
      <div class="section-label">Quick Jump Structures</div>
      <div class="chip-grid">
        ${Object.entries(STRUCTURE_DICT)
          .slice(0, 12)
          .map(([k, v]) => `<button class="chip-btn ${k === selectedStructKey ? 'active' : ''}" data-skey="${k}">${v.title.split('(')[0].trim()}</button>`)
          .join('')}
      </div>
    `;
    rightPanelBody.querySelectorAll('[data-skey]').forEach((b) => {
      b.onclick = () => { selectedStructKey = b.dataset.skey; renderRightPanel(); };
    });
  } else if (currentMode === 'compare') {
    rightPanelTitle.textContent = '📋 Intact vs. Circumcised (NHS/WHO)';
    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge nhs">NHS UK Clinical Data</span>
        <span class="badge who">WHO VMMC Evidence</span>
      </div>
      <div class="info-card">
        <h3>Clinical Cut Classification (2×2 Matrix)</h3>
        <ul>
          <li><strong>Position (High vs. Low):</strong> Determined by how far from the glans corona the scar line is placed — <em>Low</em> = few mm (minimal inner foreskin); <em>High</em> = 1–5 cm (wide inner mucosal band preserved).</li>
          <li><strong>Tightness (Tight vs. Loose):</strong> Determined by total shaft skin removed — <em>Tight</em> = smooth &amp; taut; <em>Loose</em> = mobile circumferential folds when flaccid.</li>
        </ul>
      </div>
      <table class="clinical-table">
        <thead>
          <tr><th>Clinical Feature</th><th>Uncircumcised</th><th>Circumcised</th></tr>
        </thead>
        <tbody>
          ${COMPARISON_TABLE.map((r) => `<tr><td><strong>${r.feature}</strong></td><td>${r.intact}</td><td>${r.circumcised}</td></tr>`).join('')}
        </tbody>
      </table>
      ${renderStructInspectorCard(selectedStructKey)}
    `;
  } else if (currentMode === 'layers') {
    const lst = engine.modules.layers.state;
    const depth = lst.peelDepth;
    const curLayer = SCROTAL_LAYERS[depth - 1] || SCROTAL_LAYERS[0];
    rightPanelTitle.textContent = '📋 Scrotal & Fascial Layers';
    const emergencyBanner = lst.torsion
      ? `<div class="info-card rose">
          <h4>🚨 ACUTE TESTICULAR TORSION — SURGICAL EMERGENCY</h4>
          <p><strong>3D Findings:</strong> 360° spiral twisted spermatic cord knot occluding venous outflow → arterial ischemia; high-riding transverse ("bell-clapper") dusky cyanotic Left Testis.</p>
          <ul>
            <li><strong>Salvage Window:</strong> &gt;90% salvage if detorted within <strong>&lt;6 hours</strong>; drops sharply after 12 hours!</li>
            <li><strong>Exam Signs:</strong> Sudden severe onset, nausea/vomiting, <strong>ABSENT cremasteric reflex (L1–L2)</strong>, Negative Prehn’s sign.</li>
            <li><strong>NHS / BAUS Rule:</strong> Urgent surgical exploration &amp; bilateral orchidopexy — <strong>do NOT delay theater for ultrasound</strong> when clinical suspicion is high!</li>
          </ul>
        </div>`
      : lst.orchitis
        ? `<div class="info-card amber">
            <h4>🔥 Acute Epididymo-orchitis (Differential vs. Torsion)</h4>
            <p><strong>3D Findings:</strong> Swollen, tender, hyperemic Epididymis (Caput/Corpus/Cauda) &amp; Testis in normal vertical lie (no cord twist).</p>
            <ul>
              <li><strong>Exam vs. Torsion:</strong> Gradual onset over days, dysuria/fever, <strong>INTACT cremasteric reflex</strong>, Positive Prehn’s sign (pain eases on elevation), <strong>Hyperemic increased flow</strong> on Color Doppler.</li>
              <li><strong>NHS Pathway:</strong> STI screen (&lt;35 yrs: Ceftriaxone + Doxycycline) or enteric UTI cover (&gt;35 yrs: Ofloxacin/Levofloxacin) + analgesia &amp; scrotal support.</li>
            </ul>
          </div>`
        : '';

    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge">Unified Scrotal Sac (Layers 1–2)</span>
        <span class="badge nhs">Paired Compartments (3–7)</span>
      </div>
      ${emergencyBanner}
      <div class="info-card teal">
        <h3>Layer ${curLayer.layer}: ${curLayer.name}</h3>
        <div class="latin-tag">${curLayer.latin} · Abdominal Homologue: ${curLayer.homologue}</div>
        <div class="histo-grid">
          <div class="histo-row"><strong>🔬 Tissue:</strong> ${curLayer.tissueType}</div>
          <div class="histo-row"><strong>🧬 Cells:</strong> ${curLayer.keyCells}</div>
          <div class="histo-row"><strong>⚙️ Function:</strong> ${curLayer.function}</div>
        </div>
        <p>${curLayer.summary}</p>
        <p><strong>Clinical Significance:</strong> ${curLayer.clinical}</p>
      </div>
      ${renderHistologyCard(depth <= 5 ? 'spermatic_cord' : 'testis')}
      <div class="info-card rose">
        <h4>🚨 Acute Scrotum Red Flags (NHS / BAUS)</h4>
        <ul>
          <li><strong>Testicular Torsion:</strong> Sudden severe pain, high-riding transverse testis, <em>absent cremasteric reflex</em> → Surgical exploration within <strong>6 hours</strong>!</li>
          <li><strong>Hydrocele:</strong> Painless fluid in Tunica Vaginalis → <em>transilluminates</em> cleanly.</li>
          <li><strong>Varicocele:</strong> Dilated pampiniform plexus ("bag of worms"), ~90% Left-sided (90° left renal vein drainage).</li>
        </ul>
      </div>
      ${renderStructInspectorCard(selectedStructKey)}
    `;
  } else if (currentMode === 'phimosis') {
    const cur = PHIMOSIS_GRADES.find((g) => g.id === engine.modules.phimosis.state.gradeId) || PHIMOSIS_GRADES[0];
    rightPanelTitle.textContent = '📋 NHS Phimosis & Paraphimosis';
    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge nhs">NHS Commissioning Pathway</span>
        <span class="badge ${cur.urgent ? 'urgent' : 'who'}">${cur.category}</span>
      </div>
      <div class="info-card ${cur.urgent ? 'rose' : ''}">
        <h3>${cur.grade} — ${cur.title}</h3>
        <div class="histo-grid">
          <div class="histo-row"><strong>🔬 Tissue &amp; Cellular Pathology:</strong> ${cur.histology}</div>
        </div>
        <p><strong>Clinical Examination Appearance:</strong> ${cur.appearance}</p>
        <p><strong>NHS / BAUS Management Pathway:</strong> ${cur.nhsPathway}</p>
        <p><strong>Clinical Note:</strong> ${cur.differential}</p>
      </div>
      ${renderHistologyCard(cur.id === 'bxo' ? 'bxo' : 'prepuce')}
      <div class="info-card green">
        <h4>NHS Summary: Physiological vs. Pathological</h4>
        <ul>
          <li><strong>Physiological Phimosis:</strong> Normal in infants &amp; young boys (soft, pink, non-scarred orifice). Resolves naturally by puberty in &gt;95%. <strong>Never forcibly retract!</strong></li>
          <li><strong>First-Line Medical (NHS):</strong> Topical high-potency corticosteroid (Betamethasone / Clobetasol 0.05%) for 4–8 weeks + gentle daily stretching.</li>
          <li><strong>Strict NHS Surgical Indications:</strong> Established BXO (Lichen Sclerosus), failed topical steroid therapy, recurrent severe balanoposthitis, or recurrent UTIs with urinary tract anomaly.</li>
        </ul>
      </div>
    `;
  } else if (currentMode === 'methods') {
    const st = engine.modules.methods.state;
    const activeM = WHO_METHODS.find((m) => m.id === st.methodId) || WHO_METHODS[0];
    const step = activeM.steps[st.stage] || activeM.steps[0];
    rightPanelTitle.textContent = '📋 WHO VMMC & NHS Protocol';
    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge who">WHO VMMC Manual</span>
        <span class="badge nhs">NHS / BAUS Safety</span>
      </div>
      <div class="info-card">
        <h3>${activeM.name}</h3>
        <div class="latin-tag">${activeM.org}</div>
        <p><strong>Clinical Indication:</strong> ${activeM.indication}</p>
      </div>
      <div class="info-card teal">
        <h4>Active Stage: ${step.title}</h4>
        <p>${step.desc}</p>
      </div>
      <div class="info-card rose">
        <h4>⚠️ WHO / NHS Critical Safety &amp; Contraindications</h4>
        <ul>
          <li><strong>Anesthesia (DPNB):</strong> Inject <strong>PLAIN 1% Lidocaine WITHOUT adrenaline/epinephrine</strong> at 10 &amp; 2 o’clock (adrenaline risks end-artery ischemia/necrosis!).</li>
          <li><strong>Blood &amp; Nerve Supply:</strong> ${CIRCUMCISION_CLINICAL_OVERVIEW.vascularSupply}</li>
          ${CIRCUMCISION_CLINICAL_OVERVIEW.contraindications.map((c) => `<li><strong>Contraindication:</strong> ${c}</li>`).join('')}
        </ul>
      </div>
      <div class="info-card green">
        <h4>Medical Indications (NHS / WHO / Urology)</h4>
        <ul>${CIRCUMCISION_CLINICAL_OVERVIEW.indications.map((i) => `<li>${i}</li>`).join('')}</ul>
      </div>
      <div class="info-card amber">
        <h4>Early vs. Late Surgical Complications</h4>
        <p><strong>Early:</strong> ${CIRCUMCISION_CLINICAL_OVERVIEW.earlyComplications.join(' · ')}</p>
        <p><strong>Late:</strong> ${CIRCUMCISION_CLINICAL_OVERVIEW.lateComplications.join(' · ')}</p>
      </div>
    `;
  } else if (currentMode === 'hemodynamics') {
    const st = engine.modules.hemodynamics.state;
    const ph = getHemodynamicsPhase(st.tumescence);
    const mmhgLive = Math.round(12 + st.tumescence * 94);
    const activeLayer = HEMODYNAMICS_LAYERS.find((l) => l.key === st.highlightLayer) || HEMODYNAMICS_LAYERS[3];
    rightPanelTitle.textContent = '📋 Vascular Physiology & Cross-Section';

    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge nhs">Guyton &amp; Hall · BAUS</span>
        <span class="badge who">Vascular Hemodynamics</span>
      </div>
      <div class="info-card teal">
        <h3 id="hemoPhaseTitle">${ph.phase}</h3>
        <div class="histo-grid">
          <div class="histo-row"><strong>🩸 Intracavernosal Pressure:</strong> <span id="hemoMmhg">${mmhgLive} mmHg (${ph.pressure})</span></div>
          <div class="histo-row"><strong>⬆️ Cavernosal Arterial Inflow:</strong> <span id="hemoInflow">${ph.inflow}</span></div>
          <div class="histo-row"><strong>🔒 Subtunical Emissary Veins:</strong> <span id="hemoVeins">${ph.veins}</span></div>
          <div class="histo-row"><strong>🧬 Molecular Pathway:</strong> <span id="hemoPathway">${ph.pathway}</span></div>
        </div>
        <p id="hemoSummary">${ph.summary}</p>
        <p><strong>Cutaneous Mobility (${st.anatomyMode === 'intact' ? 'Uncircumcised' : 'Circumcised'}):</strong> ${
          st.anatomyMode === 'intact'
            ? 'Double-layered mobile foreskin glides smoothly proximally over the glans corona as corpora cavernosa expand.'
            : 'Shaft skin stretches tautly over the expanding corpora cavernosa with the preserved inner mucosal cuff & healed scar line.'
        }</p>
      </div>
      <div class="info-card">
        <h3>${activeLayer.name}</h3>
        <div class="latin-tag">${activeLayer.latin}</div>
        <div class="histo-grid">
          <div class="histo-row"><strong>🔬 Tissue Type:</strong> ${activeLayer.tissueType}</div>
          <div class="histo-row"><strong>🧬 Key Cells:</strong> ${activeLayer.keyCells}</div>
          <div class="histo-row"><strong>⚙️ Function:</strong> ${activeLayer.function}</div>
        </div>
      </div>
      ${renderHistologyCard(st.highlightLayer === 'spongiosum' ? 'glans' : 'corpora_cavernosa')}
      <div class="info-card rose">
        <h4>💊 Pharmacology &amp; Acute Urology Emergency</h4>
        <ul>
          <li><strong>PDE-5 Inhibitors (Sildenafil / Tadalafil):</strong> Inhibit Phosphodiesterase-5 breakdown of <strong>cGMP</strong>, prolonging smooth muscle relaxation &amp; arterial inflow (requires intact NO signaling; strictly contraindicated with organic nitrates!).</li>
          <li><strong>Ischemic (Low-Flow) Priapism (&gt;4 Hours):</strong> Prolonged failure of veno-occlusive detumescence causes hypoxic acidotic sinusoidal trapping → <strong>NHS Urological Emergency</strong> requiring corporal aspiration &amp; phenylephrine α1 irrigation to prevent irreversible fibrosis!</li>
        </ul>
      </div>
    `;
  } else if (currentMode === 'tanner') {
    const st = engine.modules.tanner.state;
    const cur = TANNER_STAGES.find((t) => t.stage === st.tannerStage) || TANNER_STAGES[1];
    rightPanelTitle.textContent = '📋 Tanner Staging & Endocrinology (NHS)';

    const tannerChartSvg = (() => {
      const stages = [1, 2, 3, 4, 5];
      const xs = [36, 98, 160, 222, 284];
      const testVol = [2, 5, 9, 12, 20]; // mL (max 25)
      const testo = [0.5, 2.5, 8.5, 16.5, 23]; // nmol/L (max 25)
      const spl = [6.2, 6.8, 9.2, 11.4, 13.0]; // Stretched Penile Length cm (max 15)
      const phv = [5.0, 5.5, 7.6, 9.5, 2.2]; // Peak Height Velocity cm/yr (max 11)
      const toPts = (arr, maxV) =>
        arr.map((v, i) => `${xs[i]},${(116 - (v / maxV) * 88).toFixed(1)}`).join(' ');
      const actIdx = st.tannerStage - 1;
      const ax = xs[actIdx];
      return `
        <div class="info-card" style="padding:10px 12px">
          <h4 style="margin-bottom:4px">📈 Clinical Biometric &amp; Endocrine Curves (G1 → G5)</h4>
          <svg viewBox="0 0 316 144" style="width:100%;height:auto;display:block;background:var(--bg-soft,#f8fafc);border-radius:8px;border:1px solid var(--border-subtle,#e2e8f0)">
            <line x1="24" y1="116" x2="300" y2="116" stroke="#cbd5e1" stroke-width="1"/>
            <line x1="24" y1="72" x2="300" y2="72" stroke="#e2e8f0" stroke-width="0.8" stroke-dasharray="3 3"/>
            <line x1="24" y1="28" x2="300" y2="28" stroke="#e2e8f0" stroke-width="0.8" stroke-dasharray="3 3"/>
            <rect x="${ax - 18}" y="18" width="36" height="106" rx="6" fill="rgba(2,132,199,0.12)" stroke="#0284c7" stroke-width="1" stroke-dasharray="3 2"/>
            <polyline fill="none" stroke="#ea580c" stroke-width="2.4" points="${toPts(testVol, 25)}"/>
            <polyline fill="none" stroke="#0f766e" stroke-width="2.2" points="${toPts(testo, 25)}"/>
            <polyline fill="none" stroke="#2563eb" stroke-width="2.0" stroke-dasharray="4 2" points="${toPts(spl, 15)}"/>
            <polyline fill="none" stroke="#7c3aed" stroke-width="1.8" points="${toPts(phv, 11)}"/>
            ${stages
              .map(
                (s, i) => `
              <circle cx="${xs[i]}" cy="${(116 - (testVol[i] / 25) * 88).toFixed(1)}" r="${i === actIdx ? 4.5 : 3}" fill="#ea580c"/>
              <circle cx="${xs[i]}" cy="${(116 - (testo[i] / 25) * 88).toFixed(1)}" r="${i === actIdx ? 4.2 : 2.8}" fill="#0f766e"/>
              <circle cx="${xs[i]}" cy="${(116 - (spl[i] / 15) * 88).toFixed(1)}" r="${i === actIdx ? 4.0 : 2.6}" fill="#2563eb"/>
              <text x="${xs[i]}" y="133" text-anchor="middle" font-size="10" font-weight="${i === actIdx ? '700' : '500'}" fill="${i === actIdx ? '#0369a1' : '#475569'}">G${s}</text>
            `
              )
              .join('')}
          </svg>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;margin-top:6px;font-size:11px;line-height:1.35">
            <span><strong style="color:#ea580c">● Testis Vol:</strong> ${testVol[actIdx]} mL</span>
            <span><strong style="color:#0f766e">● Testosterone:</strong> ${testo[actIdx]} nmol/L</span>
            <span><strong style="color:#2563eb">● Ref SPL:</strong> ~${spl[actIdx]} cm</span>
            <span><strong style="color:#7c3aed">● Height Vel:</strong> ${phv[actIdx]} cm/yr</span>
          </div>
        </div>
      `;
    })();

    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge nhs">NHS / BSPED Endocrinology</span>
        <span class="badge who">Prader Orchidometer</span>
      </div>
      <div class="info-card teal">
        <h3>${cur.title}</h3>
        <div class="latin-tag">${cur.code} · Typical Age: ${cur.age} · Volume: ${cur.volume}</div>
        <div class="histo-grid">
          <div class="histo-row"><strong>🧬 Endocrine HPG Axis:</strong> ${cur.hormones}</div>
          <div class="histo-row"><strong>🔬 Tissue &amp; Cellular Maturation:</strong> ${cur.tissueCells}</div>
          <div class="histo-row"><strong>🩺 Genital Milestones:</strong> ${cur.genital}</div>
          <div class="histo-row"><strong>📋 Pubic Hair (P1–P5):</strong> ${cur.pubicHair}</div>
        </div>
        <p><strong>Physiological Foreskin Timeline (NHS):</strong> ${cur.prepuceNote}</p>
      </div>
      ${tannerChartSvg}
      ${renderHistologyCard('testis')}
      <div class="info-card rose">
        <h4>🚨 NHS / BSPED Pediatric Endocrinology Red Flags</h4>
        <ul>
          <li><strong>Precocious Puberty (&lt; 9 years in boys):</strong> Testicular volume <strong>≥ 4 mL</strong> before age 9 → <strong>Urgent Pediatric Endocrinology referral &amp; Brain MRI</strong> (higher CNS pathology rate in boys than girls!).</li>
          <li><strong>Delayed Puberty (&gt; 14 years in boys):</strong> Testicular volume still <strong>&lt; 4 mL</strong> at age 14 → Differentiate <em>Constitutional Delay (CDGP — most common)</em> vs. <em>Klinefelter Syndrome (47,XXY — small firm testes, ↑LH/FSH)</em> vs. <em>Kallmann Syndrome (anosmia + ↓GnRH)</em>!</li>
        </ul>
      </div>
      <table class="clinical-table">
        <thead>
          <tr><th>Stage</th><th>Prader Vol</th><th>Key Milestone</th></tr>
        </thead>
        <tbody>
          ${TANNER_STAGES.map(
            (t) => `<tr ${t.stage === st.tannerStage ? 'style="background:var(--accent-soft);font-weight:600"' : ''}><td><strong>${t.code}</strong></td><td>${t.volume.split('(')[0].trim()}</td><td>${t.genital.split(';')[0]}</td></tr>`
          ).join('')}
        </tbody>
      </table>
    `;
  } else if (currentMode === 'quiz') {
    if (quizSubMode === 'practical') {
      const station = PRACTICAL_3D_OSCE[practicalIdx];
      const rec = practicalAnswered.get(practicalIdx);
      rightPanelTitle.textContent = `🎯 3D Pin Station ${practicalIdx + 1} / ${PRACTICAL_3D_OSCE.length}`;
      rightPanelBody.innerHTML = `
        <div class="badge-row">
          <span class="badge nhs">3D Anatomy Spotter</span>
          <span class="badge who">Click Directly on 3D Model</span>
        </div>
        <div class="practical-banner">
          <h4>Station ${practicalIdx + 1}: Identify on the 3D Specimen</h4>
          <p style="font-size:12.4px; line-height:1.45; color:var(--text-main); margin:0">${station.prompt}</p>
          ${!rec ? `<button class="chip-btn" id="pHintBtn" style="align-self:flex-start">${practicalHintShown ? '💡 ' + station.hint : '💡 Show Anatomical Hint'}</button>` : ''}
        </div>
        ${
          rec
            ? `<div class="info-card ${rec.correct ? 'green' : 'rose'}">
                <h4>${rec.correct ? '✓ Exact 3D Identification!' : '✗ Incorrect Structure Clicked'}</h4>
                <p><strong>You clicked:</strong> ${rec.clickedLabel}</p>
                <p>${station.rationale}</p>
              </div>`
            : `<div class="info-card">
                <p>🖱️ Rotate freely if needed, then <strong>left-click directly on the target 3D organ/structure</strong> in the center viewport to submit your answer.</p>
              </div>`
        }
        <div class="seg-switch" style="margin-top:6px">
          <button class="btn" id="pPrevBtn" ${practicalIdx === 0 ? 'disabled' : ''}>← Previous</button>
          <button class="btn btn-primary" id="pNextBtn">${practicalIdx < PRACTICAL_3D_OSCE.length - 1 ? 'Next 3D Station →' : 'Finish Spotter'}</button>
        </div>
      `;
      document.getElementById('pHintBtn')?.addEventListener('click', () => {
        practicalHintShown = true;
        renderRightPanel();
      });
      document.getElementById('pPrevBtn').onclick = () => {
        if (practicalIdx > 0) loadPracticalStation(practicalIdx - 1);
      };
      document.getElementById('pNextBtn').onclick = () => {
        if (practicalIdx < PRACTICAL_3D_OSCE.length - 1) loadPracticalStation(practicalIdx + 1);
      };
      return;
    }

    rightPanelTitle.textContent = `🎯 OSCE Station ${quizIdx + 1} / ${OSCE_QUIZ.length}`;
    const q = OSCE_QUIZ[quizIdx];
    const record = quizAnswered.get(quizIdx);

    rightPanelBody.innerHTML = `
      <div class="badge-row">
        <span class="badge nhs">NHS / BAUS</span>
        <span class="badge who">WHO VMMC</span>
        <span class="badge">Station ${quizIdx + 1} of ${OSCE_QUIZ.length}</span>
      </div>
      <div class="info-card">
        <h3>${q.q}</h3>
      </div>
      <div style="display:flex; flex-direction:column; gap:7px">
        ${q.options
          .map((opt, idx) => {
            let cls = '';
            if (record !== undefined) {
              if (idx === q.ans) cls = 'correct';
              else if (idx === record.picked) cls = 'wrong';
            }
            return `<button class="quiz-opt ${cls}" data-qopt="${idx}" ${record !== undefined ? 'disabled' : ''}><strong>${String.fromCharCode(65 + idx)}.</strong> ${opt}</button>`;
          })
          .join('')}
      </div>
      ${
        record !== undefined
          ? `<div class="info-card ${record.correct ? 'green' : 'rose'}">
              <h4>${record.correct ? '✓ Correct Clinical Reasoning' : '✗ Review Guideline'}</h4>
              <p>${q.rationale}</p>
            </div>`
          : ''
      }
      <div class="seg-switch" style="margin-top:6px">
        <button class="btn" id="qPrevBtn" ${quizIdx === 0 ? 'disabled' : ''}>← Previous</button>
        <button class="btn btn-primary" id="qNextBtn">${quizIdx < OSCE_QUIZ.length - 1 ? 'Next Station →' : 'Finish Review'}</button>
      </div>
    `;

    rightPanelBody.querySelectorAll('[data-qopt]').forEach((b) => {
      b.onclick = () => {
        const picked = Number(b.dataset.qopt);
        const correct = picked === q.ans;
        if (correct) quizScore++;
        quizAnswered.set(quizIdx, { picked, correct });
        renderLeftPanel();
        renderRightPanel();
      };
    });
    document.getElementById('qPrevBtn').onclick = () => {
      if (quizIdx > 0) { quizIdx--; renderLeftPanel(); renderRightPanel(); }
    };
    document.getElementById('qNextBtn').onclick = () => {
      if (quizIdx < OSCE_QUIZ.length - 1) { quizIdx++; renderLeftPanel(); renderRightPanel(); }
    };
  }
}

// ============================================================================
// BOTTOM CAMERA PRESET DOCK
// ============================================================================
function renderBottomDock() {
  const mod = engine.getActiveModule();
  if (!mod?.presets) {
    bottomDock.innerHTML = '';
    return;
  }
  const labels = {
    sagittal: 'Sagittal View',
    anterior: 'Anterior View',
    perineal: 'Perineal / Root',
    posterior: 'Posterior (DRE)',
    scrotal: 'Scrotal Zoom',
    ventral: 'Ventral (Frenulum)',
    side_90: 'Side 90° Profile',
    intact_zoom: 'Zoom Intact',
    circ_zoom: 'Zoom Circumcised',
    meatus_zoom: 'Meatus Close-Up',
    frenulum_close: 'Frenulum Exam',
    scrotal_close: 'Scrotal Layers',
    penile_window: 'Penile Fascia',
    oblique: 'Clinical Exam',
    front_tip: 'Orifice Close-Up',
    top_dorsal: 'Dorsal View',
    or_view: 'OR Table View',
    distal: 'Distal View',
    top: 'Overhead View',
    axial_front: 'Axial Front',
    axial_peel: 'Stepped Peel 3/4',
    whole_side: 'Whole 3D Side',
    sagittal_split: 'Longitudinal Split',
    orchidometer_front: 'Prader Full Arc',
    threshold_zoom: '≥4 mL Threshold',
    hpg_axis: 'HPG Axis Flow',
  };

  bottomDock.innerHTML = Object.entries(mod.presets)
    .map(([k]) => `<button class="chip-btn" data-cam="${k}">${labels[k] || k}</button>`)
    .join('');

  bottomDock.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.onclick = () => {
      const p = mod.presets[btn.dataset.cam];
      if (p) engine.flyTo(p.pos, p.target, 0.5);
    };
  });
}

// ============================================================================
// TOPBAR, PANEL COLLAPSE & THEME EVENTS
// ============================================================================
function switchMode(mode) {
  currentMode = mode;
  document.querySelectorAll('#modeTabs .mode-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  if (mode === 'quiz' && quizSubMode === 'practical') {
    engine.mode = 'quiz';
    loadPracticalStation(practicalIdx);
    renderBottomDock();
    return;
  }
  engine.setMode(mode);
  renderLeftPanel();
  renderRightPanel();
  renderBottomDock();
}

document.querySelectorAll('#modeTabs .mode-btn').forEach((b) => {
  if (b.dataset.mode) b.onclick = () => switchMode(b.dataset.mode);
});

document.getElementById('dismissEduBtn').onclick = () => {
  document.getElementById('eduBanner').classList.add('hidden');
};

const labelsBtn = document.getElementById('labelsToggleBtn');
labelsBtn.onclick = () => {
  const next = !engine.showLabels;
  engine.setShowLabels(next);
  labelsBtn.classList.toggle('active', next);
};

const spinBtn = document.getElementById('spinToggleBtn');
spinBtn.onclick = () => {
  const next = !engine.controls.autoRotate;
  engine.setAutoRotate(next);
  spinBtn.classList.toggle('active', next);
};

const themeBtn = document.getElementById('themeToggleBtn');
themeBtn.onclick = () => {
  const isDark = document.body.classList.toggle('dark-mode');
  themeBtn.textContent = isDark ? 'Light' : 'Dark';
  engine.setTheme(isDark);
};

document.getElementById('resetViewBtn').onclick = () => {
  const mod = engine.getActiveModule();
  if (mod?.defaultCamera) engine.flyTo(mod.defaultCamera.pos, mod.defaultCamera.target, 0.45);
};

const toggleLeftTopBtn = document.getElementById('toggleLeftTopBtn');
const toggleRightTopBtn = document.getElementById('toggleRightTopBtn');

function setLeftPanelOpen(open) {
  leftPanel.classList.toggle('collapsed-left', !open);
  leftPanel.classList.toggle('mobile-hidden', !open);
  reopenLeftBtn.classList.toggle('hidden', open);
  toggleLeftTopBtn?.classList.toggle('active', open);
}

function setRightPanelOpen(open) {
  rightPanel.classList.toggle('collapsed-right', !open);
  rightPanel.classList.toggle('mobile-hidden', !open);
  reopenRightBtn.classList.toggle('hidden', open);
  toggleRightTopBtn?.classList.toggle('active', open);
}

document.getElementById('collapseLeftBtn').onclick = () => setLeftPanelOpen(false);
reopenLeftBtn.onclick = () => setLeftPanelOpen(true);
toggleLeftTopBtn?.addEventListener('click', () => {
  const isClosed = leftPanel.classList.contains('collapsed-left') || leftPanel.classList.contains('mobile-hidden');
  setLeftPanelOpen(isClosed);
});

document.getElementById('collapseRightBtn').onclick = () => setRightPanelOpen(false);
reopenRightBtn.onclick = () => setRightPanelOpen(true);
toggleRightTopBtn?.addEventListener('click', () => {
  const isClosed = rightPanel.classList.contains('collapsed-right') || rightPanel.classList.contains('mobile-hidden');
  setRightPanelOpen(isClosed);
});

// Mobile toggles
if (window.innerWidth <= 960) {
  setLeftPanelOpen(false);
  setRightPanelOpen(false);
}
document.getElementById('mobileLeftBtn').onclick = () => {
  const isClosed = leftPanel.classList.contains('collapsed-left') || leftPanel.classList.contains('mobile-hidden');
  setLeftPanelOpen(isClosed);
};
document.getElementById('mobileRightBtn').onclick = () => {
  const isClosed = rightPanel.classList.contains('collapsed-right') || rightPanel.classList.contains('mobile-hidden');
  setRightPanelOpen(isClosed);
};

// ============================================================================
// PROFESSOR GUIDED DISSECTION CLASS (6-STAGE ANATOMY THEATRE WALKTHROUGH)
// ============================================================================
function stopProfessorVoice() {
  try {
    window.speechSynthesis?.cancel();
  } catch (_) {}
}

function speakProfessor(text) {
  stopProfessorVoice();
  if (!classVoiceOn || !window.speechSynthesis) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.98;
    u.pitch = 1.0;
    window.speechSynthesis.speak(u);
  } catch (_) {}
}

function applyClassStage(idx) {
  classStageIdx = (idx + PROFESSOR_CLASS_STAGES.length) % PROFESSOR_CLASS_STAGES.length;
  const st = PROFESSOR_CLASS_STAGES[classStageIdx];
  selectedStructKey = st.focusKey || 'glans';

  // Switch to the stage's anatomical lab & configure live dissection state!
  switchMode(st.tab);

  if (st.tab === 'pelvis' && st.pelvisConfig) {
    const mod = engine.modules.pelvis;
    const cfg = st.pelvisConfig;
    mod.setCircumcised(cfg.circumcised);
    mod.setRetraction(cfg.retraction);
    mod.setExplode(cfg.explode || 0);
    mod.setSlice('sagittal', Boolean(cfg.sliceSagittal), cfg.sliceSagVal ?? 0.0);
    Object.entries(cfg.layers).forEach(([k, v]) => mod.setLayerMode(k, v));
    renderLeftPanel();
    renderRightPanel();
  } else if (st.tab === 'layers' && st.layersConfig) {
    const mod = engine.modules.layers;
    mod.setPeelDepth(st.layersConfig.peelDepth);
    mod.setHydrocele(st.layersConfig.hydrocele);
    mod.setVaricocele(st.layersConfig.varicocele);
    renderLeftPanel();
    renderRightPanel();
  } else if (st.tab === 'phimosis' && st.phimosisGrade) {
    engine.modules.phimosis.setGrade(st.phimosisGrade);
    renderLeftPanel();
    renderRightPanel();
  }

  if (st.cam) {
    engine.flyTo(st.cam.pos, st.cam.target, 0.7);
  }

  renderClassDock();
  speakProfessor(`${st.title}. ${st.lecture}`);
}

function renderClassDock() {
  bottomDock.classList.toggle('hidden', classActive);
  if (!classActive) {
    classDock.classList.add('hidden');
    return;
  }
  const st = PROFESSOR_CLASS_STAGES[classStageIdx];
  classDock.classList.remove('hidden');
  classDock.innerHTML = `
    <div class="class-head">
      <div class="badge-row">
        <span class="badge who">🎓 PROFESSOR’S DISSECTION CLASS · STEP ${st.num} / ${PROFESSOR_CLASS_STAGES.length}</span>
        <span class="badge nhs">${st.subtitle}</span>
      </div>
      <div style="display:flex; gap:5px">
        <button class="chip-btn ${classVoiceOn ? 'active' : ''}" id="classVoiceBtn">${classVoiceOn ? '🔊 Voice ON' : '🔇 Voice'}</button>
        <button class="chip-btn close-btn" id="classExitBtn" title="Exit Dissection Class">✕</button>
      </div>
    </div>
    <div class="class-title">${st.title}</div>
    <div class="class-lecture">${st.lecture}</div>
    <div class="class-danger">⚠️ ${st.dangerZone}</div>
    <div class="class-foot">
      <div class="chip-grid">
        ${PROFESSOR_CLASS_STAGES.map((s, i) => `<button class="chip-btn ${i === classStageIdx ? 'active' : ''}" data-cstep="${i}">${s.num}</button>`).join('')}
      </div>
      <div style="display:flex; gap:6px">
        <button class="btn" id="classPrevBtn">← Prev</button>
        <button class="btn btn-primary" id="classNextBtn">${classStageIdx < PROFESSOR_CLASS_STAGES.length - 1 ? 'Next Dissection Step →' : 'Finish & Take OSCE Quiz →'}</button>
      </div>
    </div>
  `;

  document.getElementById('classVoiceBtn').onclick = () => {
    classVoiceOn = !classVoiceOn;
    renderClassDock();
    if (classVoiceOn) speakProfessor(`${st.title}. ${st.lecture}`);
    else stopProfessorVoice();
  };
  document.getElementById('classExitBtn').onclick = () => {
    classActive = false;
    stopProfessorVoice();
    renderClassDock();
  };
  document.getElementById('classPrevBtn').onclick = () => applyClassStage(classStageIdx - 1);
  document.getElementById('classNextBtn').onclick = () => {
    if (classStageIdx < PROFESSOR_CLASS_STAGES.length - 1) {
      applyClassStage(classStageIdx + 1);
    } else {
      classActive = false;
      stopProfessorVoice();
      renderClassDock();
      setLeftPanelOpen(true);
      setRightPanelOpen(true);
      switchMode('quiz');
    }
  };
  classDock.querySelectorAll('[data-cstep]').forEach((b) => {
    b.onclick = () => applyClassStage(Number(b.dataset.cstep));
  });
}

startClassBtn?.addEventListener('click', () => {
  classActive = !classActive;
  if (classActive) {
    // Give full unobstructed theatre view on narrow screens!
    if (window.innerWidth <= 1280) {
      setLeftPanelOpen(false);
      setRightPanelOpen(false);
    }
    applyClassStage(0);
  } else {
    stopProfessorVoice();
    renderClassDock();
  }
});

// Embedded Studio Bridge (when hosted inside AnatoLab 3D Pro /test/)
const _urlParams = new URLSearchParams(window.location.search);
const _validModes = ['pelvis', 'compare', 'layers', 'phimosis', 'methods', 'hemodynamics', 'tanner', 'quiz'];
const _applyStudioTheme = (dark) => {
  const isDarkNow = Boolean(dark);
  document.body.classList.toggle('dark-mode', isDarkNow);
  if (themeBtn) themeBtn.textContent = isDarkNow ? 'Light' : 'Dark';
  engine.setTheme(isDarkNow);
};

if (_urlParams.get('embed') === '1') {
  document.body.classList.add('embedded-studio');
  document.getElementById('eduBanner')?.classList.add('hidden');
  const openSurgBtn = document.getElementById('openSurgicalWalkBtn');
  if (openSurgBtn) {
    openSurgBtn.addEventListener('click', () => {
      stopProfessorVoice();
      try {
        window.parent.postMessage({ type: 'anatolab-open-surgical' }, '*');
      } catch {}
    });
  }
  syncTopbarOffset();
}
if (_urlParams.get('theme') === 'dark') {
  _applyStudioTheme(true);
}

window.addEventListener('message', (ev) => {
  const msg = ev.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'anatolab-theme') {
    _applyStudioTheme(Boolean(msg.dark));
  } else if (msg.type === 'anatolab-male-mode' && _validModes.includes(msg.mode)) {
    switchMode(msg.mode);
  } else if (msg.type === 'anatolab-male-active' && !msg.active) {
    stopProfessorVoice();
  }
});

// Initial render
const _initMode = _urlParams.get('mode');
switchMode(_validModes.includes(_initMode) ? _initMode : 'pelvis');
