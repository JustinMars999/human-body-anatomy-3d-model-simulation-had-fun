import * as THREE from 'three';
import { NIH_ORGANS } from '../data/nihCatalog.js?v=14';
import { lookupStructureInfo } from '../data/structureFunctions.js?v=40';

/**
 * Authentic Hospital CT (Hounsfield Units + Soft/Lung/Bone Windowing) & T1/T2 MRI Tissue Contrast Profiles
 * + Deep-Dive Organ Lab Mapping (click any organ in 3D or CT/MRI -> zoom & launch its close-up interactive lab!)
 */
export const RADIOLOGY_PROFILES = {
  skin_shell:       { ctFill: 'rgba(58,66,78,0.42)',    ctStroke: 'rgba(130,145,165,0.55)', mriFill: 'rgba(135,148,168,0.34)', mriStroke: 'rgba(226,232,240,0.68)', t1Fill: 'rgba(226,232,242,0.52)', t1Stroke: 'rgba(248,250,252,0.85)', tissue: 'fat',   hu: '-100 HU (Subcut. Fat)', mri: 'T2 Mod-Bright · T1 Bright Fat', zOrder: 0 },
  lung:             { ctFill: 'rgba(10,14,22,0.92)',    ctStroke: 'rgba(120,136,158,0.58)', mriFill: 'rgba(6,9,15,0.94)',      mriStroke: 'rgba(95,112,135,0.50)',  t1Fill: 'rgba(6,9,15,0.94)',      t1Stroke: 'rgba(95,112,135,0.50)',  tissue: 'lung',  hu: '-800 HU (Air-Filled)',  mri: 'Signal Void (Air)',    zOrder: 2, deepDive: { label: 'Breathing & Alveoli', mode: 'physio', sub: 'chemical', chemSub: 'gas_exchange' } },
  trachea:          { ctFill: 'rgba(4,7,12,0.96)',      ctStroke: 'rgba(205,218,232,0.88)', mriFill: 'rgba(4,7,12,0.96)',      mriStroke: 'rgba(148,163,184,0.75)', t1Fill: 'rgba(4,7,12,0.96)',      t1Stroke: 'rgba(148,163,184,0.75)', tissue: 'lung',  hu: '-980 HU (Airway)',      mri: 'Signal Void Lumen',    zOrder: 6, deepDive: { label: 'Breathing & Alveoli', mode: 'physio', sub: 'chemical', chemSub: 'gas_exchange' } },
  larynx:           { ctFill: 'rgba(12,16,24,0.90)',    ctStroke: 'rgba(215,226,238,0.88)', mriFill: 'rgba(28,36,48,0.86)',    mriStroke: 'rgba(165,180,198,0.78)', t1Fill: 'rgba(32,40,54,0.86)',    t1Stroke: 'rgba(165,180,198,0.78)', tissue: 'lung',  hu: '-850 HU / +120 HU Cart.', mri: 'Airway Void + Cartilage', zOrder: 6, deepDive: { label: 'Nose, Throat & ENT', mode: 'skin_hand', sub: 'nose_mouth' } },
  heart:            { ctFill: 'rgba(196,208,222,0.84)', ctStroke: 'rgba(241,245,249,0.92)', mriFill: 'rgba(92,106,126,0.86)',  mriStroke: 'rgba(203,213,225,0.85)', t1Fill: 'rgba(124,138,158,0.86)', t1Stroke: 'rgba(215,225,238,0.86)', tissue: 'soft',  hu: '+55 HU (+220 IV Contrast)', mri: 'Dark Flow Void + Myocardium', zOrder: 5, deepDive: { label: 'Heart ECG & Valves', mode: 'blood', viewMode: 'ecg_valves' } },
  blood_vasculature:{ ctFill: 'rgba(232,240,250,0.90)', ctStroke: 'rgba(255,255,255,0.96)', mriFill: 'rgba(24,32,46,0.90)',    mriStroke: 'rgba(186,204,226,0.82)', t1Fill: 'rgba(30,38,52,0.90)',    t1Stroke: 'rgba(186,204,226,0.82)', tissue: 'soft',  hu: '+240 HU (Contrast Aorta)', mri: 'Rapid Flow Signal Void', zOrder: 7, deepDive: { label: 'Full-Body Blood Flow', mode: 'blood', viewMode: 'circulation' } },
  liver:            { ctFill: 'rgba(148,160,176,0.84)', ctStroke: 'rgba(203,213,225,0.86)', mriFill: 'rgba(84,96,114,0.86)',   mriStroke: 'rgba(160,176,196,0.82)', t1Fill: 'rgba(154,166,184,0.86)', t1Stroke: 'rgba(214,226,240,0.88)', tissue: 'soft',  hu: '+60 HU (Parenchyma)',    mri: 'T2 Low-Int · T1 Brighter than Spleen', zOrder: 3, deepDive: { label: 'Liver, Bile & Lobule', mode: 'physio', sub: 'digestive', digestSub: 'liver_bile' } },
  spleen:           { ctFill: 'rgba(134,148,165,0.84)', ctStroke: 'rgba(198,210,225,0.86)', mriFill: 'rgba(154,168,188,0.86)', mriStroke: 'rgba(218,228,240,0.86)', t1Fill: 'rgba(96,108,126,0.86)',  t1Stroke: 'rgba(176,190,208,0.84)', tissue: 'soft',  hu: '+50 HU (Soft Tissue)',   mri: 'T2 Brighter than Liver · T1 Darker', zOrder: 4, deepDive: { label: 'Immune & Lymphatic', mode: 'physio', sub: 'endo_immune', eiSub: 'immune' } },
  pancreas:         { ctFill: 'rgba(128,142,158,0.85)', ctStroke: 'rgba(195,208,222,0.88)', mriFill: 'rgba(132,146,166,0.86)', mriStroke: 'rgba(205,218,234,0.85)', t1Fill: 'rgba(162,174,192,0.86)', t1Stroke: 'rgba(220,232,244,0.88)', tissue: 'soft',  hu: '+45 HU (Retroperitoneal)', mri: 'T1 Bright Acinar Protein', zOrder: 5, deepDive: { label: 'Endocrine & Islets', mode: 'physio', sub: 'endo_immune', eiSub: 'endocrine' } },
  kidney_left:      { ctFill: 'rgba(164,178,196,0.86)', ctStroke: 'rgba(226,236,246,0.90)', mriFill: 'rgba(176,192,212,0.86)', mriStroke: 'rgba(235,244,252,0.92)', t1Fill: 'rgba(118,132,150,0.86)', t1Stroke: 'rgba(194,208,226,0.86)', tissue: 'fluid', hu: '+35 to +140 HU (Cortex)', mri: 'T2 Hyperintense · T1 Corticomedullary', zOrder: 5, deepDive: { label: 'Kidney & Nephron Lab', mode: 'physio', sub: 'digestive', digestSub: 'renal_urinary' } },
  kidney_right:     { ctFill: 'rgba(164,178,196,0.86)', ctStroke: 'rgba(226,236,246,0.90)', mriFill: 'rgba(176,192,212,0.86)', mriStroke: 'rgba(235,244,252,0.92)', t1Fill: 'rgba(118,132,150,0.86)', t1Stroke: 'rgba(194,208,226,0.86)', tissue: 'fluid', hu: '+35 to +140 HU (Cortex)', mri: 'T2 Hyperintense · T1 Corticomedullary', zOrder: 5, deepDive: { label: 'Kidney & Nephron Lab', mode: 'physio', sub: 'digestive', digestSub: 'renal_urinary' } },
  small_intestine:  { ctFill: 'rgba(98,110,126,0.74)',  ctStroke: 'rgba(168,182,198,0.78)', mriFill: 'rgba(138,154,174,0.76)', mriStroke: 'rgba(212,224,238,0.80)', t1Fill: 'rgba(72,84,100,0.76)',   t1Stroke: 'rgba(154,168,186,0.78)', tissue: 'soft',  hu: '+25 HU (Loops + Gas)',   mri: 'T2 Bright Fluid · T1 Dark Lumen', zOrder: 3, deepDive: { label: 'Eating & GI Tract', mode: 'physio', sub: 'digestive', digestSub: 'gi_tract' } },
  large_intestine:  { ctFill: 'rgba(84,96,112,0.76)',   ctStroke: 'rgba(156,170,188,0.80)', mriFill: 'rgba(116,130,148,0.78)', mriStroke: 'rgba(195,208,224,0.82)', t1Fill: 'rgba(66,78,94,0.78)',    t1Stroke: 'rgba(148,162,180,0.78)', tissue: 'soft',  hu: '-200 to +30 HU (Haustra)', mri: 'Mottled Gas & Fluid', zOrder: 3, deepDive: { label: 'Eating & GI Tract', mode: 'physio', sub: 'digestive', digestSub: 'gi_tract' } },
  urinary_bladder:  { ctFill: 'rgba(72,84,100,0.86)',   ctStroke: 'rgba(164,178,196,0.85)', mriFill: 'rgba(234,244,255,0.94)', mriStroke: 'rgba(255,255,255,0.98)', t1Fill: 'rgba(26,34,48,0.92)',    t1Stroke: 'rgba(148,163,184,0.78)', tissue: 'fluid', hu: '+10 HU (Hypodense Urine)', mri: 'T2 Bright White (WW2!) · T1 Dark Urine', zOrder: 6, deepDive: { label: 'Kidney & Bladder Lab', mode: 'physio', sub: 'digestive', digestSub: 'renal_urinary' } },
  prostate:         { ctFill: 'rgba(122,135,152,0.86)', ctStroke: 'rgba(190,204,220,0.88)', mriFill: 'rgba(168,184,204,0.86)', mriStroke: 'rgba(228,238,248,0.88)', t1Fill: 'rgba(114,126,144,0.86)', t1Stroke: 'rgba(186,200,218,0.85)', tissue: 'soft',  hu: '+40 HU (Glandular)',     mri: 'T2 Bright Peripheral Zone', zOrder: 6, deepDive: { label: 'Male Repro Lab', mode: 'skin_hand', sub: 'male_repro' } },
  uterus:           { ctFill: 'rgba(132,146,162,0.86)', ctStroke: 'rgba(198,210,224,0.88)', mriFill: 'rgba(178,192,212,0.86)', mriStroke: 'rgba(236,244,252,0.90)', t1Fill: 'rgba(118,130,148,0.86)', t1Stroke: 'rgba(188,202,220,0.86)', tissue: 'soft',  hu: '+45 HU (Myometrium)',    mri: 'T2 Zonal Anatomy (Bright Endo)', zOrder: 6, deepDive: { label: 'Female Repro Lab', mode: 'skin_hand', sub: 'female_repro' } },
  ovary:            { ctFill: 'rgba(116,130,146,0.86)', ctStroke: 'rgba(188,202,218,0.88)', mriFill: 'rgba(196,210,228,0.88)', mriStroke: 'rgba(240,248,255,0.92)', t1Fill: 'rgba(94,106,124,0.86)',  t1Stroke: 'rgba(170,184,202,0.85)', tissue: 'fluid', hu: '+30 HU (Follicles)',     mri: 'T2 Bright Follicles · T1 Dark', zOrder: 6, deepDive: { label: 'Fertilization & Embryo', mode: 'skin_hand', sub: 'embryology' } },
  thymus:           { ctFill: 'rgba(112,126,144,0.82)', ctStroke: 'rgba(182,196,214,0.85)', mriFill: 'rgba(148,162,182,0.84)', mriStroke: 'rgba(212,224,238,0.86)', t1Fill: 'rgba(128,142,162,0.84)', t1Stroke: 'rgba(196,210,226,0.84)', tissue: 'soft',  hu: '+30 HU (Ant. Mediastinum)', mri: 'Intermediate T1/T2',     zOrder: 5, deepDive: { label: 'Immune & Thymus Lab', mode: 'physio', sub: 'endo_immune', eiSub: 'immune' } },
  brain:            { ctFill: 'rgba(136,148,164,0.88)', ctStroke: 'rgba(232,240,248,0.92)', mriFill: 'rgba(176,190,208,0.88)', mriStroke: 'rgba(244,248,255,0.96)', t1Fill: 'rgba(164,176,194,0.88)', t1Stroke: 'rgba(214,224,238,0.88)', tissue: 'soft',  hu: '+35 HU (Grey/White Matter)', mri: 'T2 Bright CSF · T1 Dark CSF', zOrder: 5, deepDive: { label: '3D Brain & Cranial Nerves', mode: 'nervous' } },
  spinal_cord:      { ctFill: 'rgba(176,188,204,0.90)', ctStroke: 'rgba(245,250,255,0.95)', mriFill: 'rgba(234,244,255,0.95)', mriStroke: 'rgba(255,255,255,0.98)', t1Fill: 'rgba(54,64,80,0.92)',    t1Stroke: 'rgba(148,163,184,0.80)', tissue: 'fluid', hu: '+35 HU + Vertebral Canal', mri: 'T2 Bright CSF Halo · T1 Dark CSF', zOrder: 8, deepDive: { label: 'Brain & Spinal Cord', mode: 'nervous' } },
  sternum:          { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    tissue: 'bone',  hu: '+850 HU (Cortical Bone)', mri: 'Dark Cortex · T1 Bright Fatty Marrow', zOrder: 8, deepDive: { label: '206-Bone Skeleton', mode: 'skeleton' } },
  pelvis:           { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    tissue: 'bone',  hu: '+900 HU (Cortical Bone)', mri: 'Dark Cortex · T1 Bright Fatty Marrow', zOrder: 8, deepDive: { label: 'Spine & Pelvis Lab', mode: 'skeleton' } },
  knee_left:        { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    tissue: 'bone',  hu: '+950 HU (Femur/Tibia)',   mri: 'Dark Cortex · T1 Bright Marrow', zOrder: 8, deepDive: { label: 'Leg & Knee Mechanics', mode: 'physio', sub: 'muscle' } },
  knee_right:       { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    tissue: 'bone',  hu: '+950 HU (Femur/Tibia)',   mri: 'Dark Cortex · T1 Bright Marrow', zOrder: 8, deepDive: { label: 'Leg & Knee Mechanics', mode: 'physio', sub: 'muscle' } },
};

export const AXIAL_LANDMARKS = [
  { label: 'Brain',      y: 0.83,  tag: 'Cranium' },
  { label: 'T4 Carina',  y: 0.55,  tag: 'T4 · Trachea & Thymus' },
  { label: 'T8 Heart',   y: 0.475, tag: 'T8 · 4-Chamber Heart' },
  { label: 'T12 Liver',  y: 0.36,  tag: 'T12 · Liver, Spleen & Pancreas' },
  { label: 'L1 Kidneys', y: 0.30,  tag: 'L1 · Bilateral Kidneys' },
  { label: 'L4 Pelvis',  y: 0.04,  tag: 'L4–S2 · Pelvis & Bladder' },
];

export class RadiologySliceViewer {
  constructor(container, atlasMod, callbacks = {}) {
    this.container = container;
    this.atlasMod = atlasMod;
    this.callbacks = callbacks;
    this.triCache = new Map();
    this.hitRegions = [];
    this.hoveredOrganId = null;
    this.selectedOrganId = null;
    this.showSliceLabels = true;
    this.viewModality = 'split'; // 'split' | 'ct' | 'mri'
    this.ctWindow = 'soft';      // 'soft' | 'lung' | 'bone'
    this.mriSeq = 't2';          // 't2' | 't1'
    this.spotterActive = false;
    this.spotterTargetId = null;
    this.spotterScore = 0;
    this.spotterTotal = 0;
    this.spotterFeedback = '';
    this.minimized = false;
    this.axis = 'axial';
    this.pos = 0.475;

    this._buildDom();
  }

  _buildDom() {
    this.container.innerHTML = `
      <div class="rad-tray-head">
        <div class="rad-head-left">
          <span class="rad-live-dot"></span>
          <strong class="rad-title">Synchronized CT &amp; MRI PACS</strong>
          <span class="rad-mm-badge" id="radMmBadge">Height 1,385 mm</span>
          <span class="rad-level-text" id="radLevelText">T5–T8 · Mid-Thorax</span>
        </div>
        <div class="rad-head-right">
          <button class="chip-btn active" data-radmode="split" title="Split CT + MRI">Split</button>
          <button class="chip-btn" data-radmode="ct" title="CT Hounsfield Only">CT</button>
          <button class="chip-btn" data-radmode="mri" title="MRI Only">MRI</button>
          <button class="chip-btn active" id="radLabelsBtn" title="Toggle organ labels on CT & MRI">Labels</button>
          <button class="chip-btn" id="radSpotterBtn" title="Radiology OSCE Spotter Quiz on this slice!">Spotter Quiz</button>
          <button class="chip-btn" id="radMinBtn" title="Minimize / Expand Radiology Split">▾</button>
        </div>
      </div>

      <div class="rad-body" id="radBody">
        <div class="rad-pacs-toolbar">
          <div class="rad-landmarks-row" id="radLandmarksRow">
            ${AXIAL_LANDMARKS.map((lm) => `<button class="rad-lm-btn" data-lmy="${lm.y}">${lm.label}</button>`).join('')}
          </div>
          <div class="rad-window-row">
            <span class="rad-w-lbl">CT</span>
            <button class="rad-w-btn active" data-ctwin="soft" title="Soft Tissue Window (W:400 L:40)">Soft</button>
            <button class="rad-w-btn" data-ctwin="lung" title="Lung Window (W:1500 L:-600)">Lung</button>
            <button class="rad-w-btn" data-ctwin="bone" title="Bone Window (W:2000 L:500)">Bone</button>
            <span class="rad-w-lbl" style="margin-left:5px">MRI</span>
            <button class="rad-w-btn active" data-mriseq="t2" title="T2-Weighted: Water/CSF is Bright White (WW2)">T2</button>
            <button class="rad-w-btn" data-mriseq="t1" title="T1-Weighted: Fat Bright, Water/CSF Dark">T1</button>
          </div>
        </div>

        <div class="rad-spotter-bar hidden" id="radSpotterBar"></div>

        <div class="rad-canvases" id="radCanvases">
          <div class="rad-panel" id="radCtPanel">
            <div class="rad-panel-tag" id="radCtTag">CT · SOFT TISSUE (W:400 L:40)</div>
            <canvas id="radCtCanvas" width="268" height="204"></canvas>
          </div>
          <div class="rad-panel" id="radMriPanel">
            <div class="rad-panel-tag rad-mri-tag" id="radMriTag">T2-WEIGHTED MRI · WATER = WHITE</div>
            <canvas id="radMriCanvas" width="268" height="204"></canvas>
          </div>
        </div>

        <div class="rad-footer" id="radFooter">
          <span class="rad-foot-hint">Scroll wheel over scan to step slices · Switch CT Windows (Soft/Lung/Bone) &amp; MRI T1/T2 · Click any organ to zoom.</span>
        </div>
      </div>
    `;

    this.ctCanvas = this.container.querySelector('#radCtCanvas');
    this.mriCanvas = this.container.querySelector('#radMriCanvas');
    this.ctPanel = this.container.querySelector('#radCtPanel');
    this.mriPanel = this.container.querySelector('#radMriPanel');
    this.ctTag = this.container.querySelector('#radCtTag');
    this.mriTag = this.container.querySelector('#radMriTag');
    this.canvasesWrap = this.container.querySelector('#radCanvases');
    this.ctCtx = this.ctCanvas.getContext('2d');
    this.mriCtx = this.mriCanvas.getContext('2d');
    this.mmBadge = this.container.querySelector('#radMmBadge');
    this.levelText = this.container.querySelector('#radLevelText');
    this.footer = this.container.querySelector('#radFooter');
    this.radBody = this.container.querySelector('#radBody');
    this.landmarksRow = this.container.querySelector('#radLandmarksRow');
    this.spotterBar = this.container.querySelector('#radSpotterBar');
    this.labelsBtn = this.container.querySelector('#radLabelsBtn');
    this.spotterBtn = this.container.querySelector('#radSpotterBtn');

    this.container.querySelectorAll('[data-radmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.viewModality = btn.dataset.radmode;
        this.container.querySelectorAll('[data-radmode]').forEach((b) => b.classList.toggle('active', b === btn));
        this.ctPanel.style.display = this.viewModality === 'mri' ? 'none' : '';
        this.mriPanel.style.display = this.viewModality === 'ct' ? 'none' : '';
        this.canvasesWrap.style.gridTemplateColumns = this.viewModality === 'split' ? '1fr 1fr' : '1fr';
        this.render(this.axis, this.pos, this.selectedOrganId);
      });
    });

    this.container.querySelectorAll('[data-ctwin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.ctWindow = btn.dataset.ctwin;
        this.container.querySelectorAll('[data-ctwin]').forEach((b) => b.classList.toggle('active', b === btn));
        this.ctTag.textContent =
          this.ctWindow === 'lung'
            ? 'CT · LUNG WINDOW (W:1500 L:-600)'
            : this.ctWindow === 'bone'
            ? 'CT · BONE WINDOW (W:2000 L:500)'
            : 'CT · SOFT TISSUE (W:400 L:40)';
        this.render(this.axis, this.pos, this.selectedOrganId);
      });
    });

    this.container.querySelectorAll('[data-mriseq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mriSeq = btn.dataset.mriseq;
        this.container.querySelectorAll('[data-mriseq]').forEach((b) => b.classList.toggle('active', b === btn));
        this.mriTag.textContent =
          this.mriSeq === 't1'
            ? 'T1-WEIGHTED MRI · FAT BRIGHT / CSF DARK'
            : 'T2-WEIGHTED MRI · WATER = WHITE (WW2)';
        this.render(this.axis, this.pos, this.selectedOrganId);
      });
    });

    this.labelsBtn.addEventListener('click', () => {
      this.showSliceLabels = !this.showSliceLabels;
      this.labelsBtn.classList.toggle('active', this.showSliceLabels);
      this.render(this.axis, this.pos, this.selectedOrganId);
    });

    this.spotterBtn.addEventListener('click', () => {
      this.spotterActive = !this.spotterActive;
      this.spotterBtn.classList.toggle('active', this.spotterActive);
      if (this.spotterActive) {
        this.showSliceLabels = false;
        this.labelsBtn.classList.remove('active');
        this.spotterFeedback = '';
        this._pickNewSpotterTarget();
      } else {
        this.showSliceLabels = true;
        this.labelsBtn.classList.add('active');
        this.spotterBar.classList.add('hidden');
      }
      this.render(this.axis, this.pos, this.selectedOrganId);
    });

    this.container.querySelector('#radMinBtn').addEventListener('click', (e) => {
      this.minimized = !this.minimized;
      this.radBody.style.display = this.minimized ? 'none' : '';
      e.currentTarget.textContent = this.minimized ? '▴' : '▾';
    });

    this.container.querySelectorAll('.rad-lm-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const y = parseFloat(btn.dataset.lmy);
        if (this.callbacks.onJumpAxial) this.callbacks.onJumpAxial(y);
      });
    });

    const bindCanvasEvents = (canvas) => {
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.025 : -0.025;
        if (this.callbacks.onStepSlice) this.callbacks.onStepSlice(step);
      }, { passive: false });
      canvas.addEventListener('pointermove', (e) => {
        const hit = this._pickOrganAt(canvas, e.clientX, e.clientY);
        if (hit !== this.hoveredOrganId) {
          this.hoveredOrganId = hit;
          canvas.style.cursor = hit ? 'pointer' : 'crosshair';
          this.render(this.axis, this.pos, this.selectedOrganId);
        }
        if (!this.spotterActive && this.callbacks.onHoverOrgan) {
          this.callbacks.onHoverOrgan(hit, e.clientX, e.clientY);
        }
      });
      canvas.addEventListener('pointerleave', () => {
        if (this.hoveredOrganId) {
          this.hoveredOrganId = null;
          this.render(this.axis, this.pos, this.selectedOrganId);
        }
        if (this.callbacks.onHoverOrgan) this.callbacks.onHoverOrgan(null, 0, 0);
      });
      canvas.addEventListener('click', (e) => {
        const hit = this._pickOrganAt(canvas, e.clientX, e.clientY);
        if (!hit) return;
        if (this.spotterActive && this.spotterTargetId) {
          this.spotterTotal += 1;
          const clickedName = NIH_ORGANS[hit]?.name.replace(/\s*\(.*?\)/g, '') || hit;
          const targetName = NIH_ORGANS[this.spotterTargetId]?.name.replace(/\s*\(.*?\)/g, '') || this.spotterTargetId;
          if (hit === this.spotterTargetId) {
            this.spotterScore += 1;
            const prof = RADIOLOGY_PROFILES[hit];
            this.spotterFeedback = `<span style="color:#4ade80">Correct!</span> <strong>${targetName}</strong> (${prof?.hu || '+45 HU'})`;
            this.selectedOrganId = hit;
            setTimeout(() => {
              if (this.spotterActive) {
                this._pickNewSpotterTarget(hit);
                this.render(this.axis, this.pos, this.selectedOrganId);
              }
            }, 900);
          } else {
            this.spotterFeedback = `<span style="color:#fbbf24">You clicked ${clickedName}</span> — try finding <strong>${targetName}</strong>!`;
          }
          this._renderSpotterBar();
          this.render(this.axis, this.pos, this.selectedOrganId);
          return;
        }
        if (this.callbacks.onSelectOrgan) {
          this.selectedOrganId = hit;
          this.callbacks.onSelectOrgan(hit);
          this.render(this.axis, this.pos, this.selectedOrganId);
        }
      });
    };

    bindCanvasEvents(this.ctCanvas);
    bindCanvasEvents(this.mriCanvas);
  }

  _pickNewSpotterTarget(excludeId = null) {
    const candidates = this.hitRegions
      .map((h) => h.organId)
      .filter((id, idx, arr) => id !== 'skin_shell' && NIH_ORGANS[id] && arr.indexOf(id) === idx);
    const pool = candidates.length > 1 ? candidates.filter((id) => id !== excludeId) : candidates;
    this.spotterTargetId = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    this._renderSpotterBar();
  }

  _renderSpotterBar() {
    if (!this.spotterActive) {
      this.spotterBar.classList.add('hidden');
      return;
    }
    this.spotterBar.classList.remove('hidden');
    const targetName = this.spotterTargetId && NIH_ORGANS[this.spotterTargetId]
      ? NIH_ORGANS[this.spotterTargetId].name.replace(/\s*\(.*?\)/g, '')
      : null;
    this.spotterBar.innerHTML = targetName
      ? `<span><strong>OSCE SPOTTER:</strong> Click <strong>${targetName}</strong> on the CT or MRI scan</span>
         <span class="rad-spotter-meta">${this.spotterFeedback || `Score ${this.spotterScore}/${this.spotterTotal}`}</span>`
      : `<span>Move the slice slider to a level with visible organs to quiz!</span>`;
  }

  setVisible(visible) {
    this.container.classList.toggle('hidden', !visible);
    if (visible) {
      this.render(this.axis, this.pos, this.selectedOrganId);
    }
  }

  _pickOrganAt(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = ((clientX - rect.left) / rect.width) * canvas.width;
    const py = ((clientY - rect.top) / rect.height) * canvas.height;
    let best = null;
    let bestScore = Infinity;
    for (let i = this.hitRegions.length - 1; i >= 0; i--) {
      const h = this.hitRegions[i];
      if (h.organId === 'skin_shell') continue;
      if (px >= h.minPx - 6 && px <= h.maxPx + 6 && py >= h.minPy - 6 && py <= h.maxPy + 6) {
        const d = Math.hypot(px - h.cx, py - h.cy);
        const areaPenalty = Math.sqrt((h.maxPx - h.minPx) * (h.maxPy - h.minPy)) * 0.22;
        const score = d + areaPenalty;
        if (score < bestScore) {
          bestScore = score;
          best = h.organId;
        }
      }
    }
    return best;
  }

  _getOrganTriangles(organId, group) {
    const key = `${organId}_${group.userData.cacheKey || ''}_${this.atlasMod.state.explode.toFixed(2)}`;
    if (this.triCache.has(key)) return this.triCache.get(key);

    group.updateMatrixWorld(true);
    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const arr = [];
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    group.traverse((ch) => {
      if (!ch.isMesh || !ch.geometry) return;
      const pos = ch.geometry.attributes.position;
      if (!pos) return;
      const mat = ch.matrixWorld;
      const idx = ch.geometry.index;
      const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
      const stride = triCount > 36000 ? 3 : triCount > 18000 ? 2 : 1;

      for (let t = 0; t < triCount; t += stride) {
        const i0 = idx ? idx.getX(t * 3) : t * 3;
        const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        vA.fromBufferAttribute(pos, i0).applyMatrix4(mat);
        vB.fromBufferAttribute(pos, i1).applyMatrix4(mat);
        vC.fromBufferAttribute(pos, i2).applyMatrix4(mat);
        arr.push(vA.x, vA.y, vA.z, vB.x, vB.y, vB.z, vC.x, vC.y, vC.z);
        if (vA.x < minX) minX = vA.x; if (vA.x > maxX) maxX = vA.x;
        if (vB.x < minX) minX = vB.x; if (vB.x > maxX) maxX = vB.x;
        if (vC.x < minX) minX = vC.x; if (vC.x > maxX) maxX = vC.x;
        if (vA.y < minY) minY = vA.y; if (vA.y > maxY) maxY = vA.y;
        if (vB.y < minY) minY = vB.y; if (vB.y > maxY) maxY = vB.y;
        if (vC.y < minY) minY = vC.y; if (vC.y > maxY) maxY = vC.y;
        if (vA.z < minZ) minZ = vA.z; if (vA.z > maxZ) maxZ = vA.z;
        if (vB.z < minZ) minZ = vB.z; if (vB.z > maxZ) maxZ = vB.z;
        if (vC.z < minZ) minZ = vC.z; if (vC.z > maxZ) maxZ = vC.z;
      }
    });

    const entry = { tris: new Float32Array(arr), minX, maxX, minY, maxY, minZ, maxZ };
    if (this.triCache.size > 60) this.triCache.clear();
    this.triCache.set(key, entry);
    return entry;
  }

  _intersectOrgan(entry, axis, pos) {
    if (axis === 'axial' && (pos < entry.minY || pos > entry.maxY)) return null;
    if (axis === 'coronal' && (pos < entry.minZ || pos > entry.maxZ)) return null;
    if (axis === 'sagittal' && (pos < entry.minX || pos > entry.maxX)) return null;

    const tris = entry.tris;
    const segs = [];
    const ptsU = [];
    const ptsV = [];
    const aIdx = axis === 'axial' ? 1 : axis === 'coronal' ? 2 : 0;

    const toUV = (x, y, z) => {
      if (axis === 'axial') return [x, -z];
      if (axis === 'coronal') return [x, -y];
      return [-z, -y];
    };

    for (let i = 0; i < tris.length; i += 9) {
      const d0 = tris[i + aIdx] - pos;
      const d1 = tris[i + 3 + aIdx] - pos;
      const d2 = tris[i + 6 + aIdx] - pos;

      if ((d0 > 0 && d1 > 0 && d2 > 0) || (d0 < 0 && d1 < 0 && d2 < 0)) continue;

      const hits = [];
      const checkEdge = (oA, dA, oB, dB) => {
        if ((dA > 0 && dB <= 0) || (dA <= 0 && dB > 0) || (dA < 0 && dB >= 0) || (dA >= 0 && dB < 0)) {
          const denom = dA - dB;
          if (Math.abs(denom) < 1e-7) return;
          const t = dA / denom;
          if (t < 0 || t > 1) return;
          const x = tris[oA] + (tris[oB] - tris[oA]) * t;
          const y = tris[oA + 1] + (tris[oB + 1] - tris[oA + 1]) * t;
          const z = tris[oA + 2] + (tris[oB + 2] - tris[oA + 2]) * t;
          hits.push(toUV(x, y, z));
        }
      };

      checkEdge(i, d0, i + 3, d1);
      checkEdge(i + 3, d1, i + 6, d2);
      checkEdge(i + 6, d2, i, d0);

      if (hits.length >= 2) {
        segs.push(hits[0][0], hits[0][1], hits[1][0], hits[1][1]);
        ptsU.push(hits[0][0], hits[1][0]);
        ptsV.push(hits[0][1], hits[1][1]);
      }
    }

    if (segs.length < 4) return null;
    return { segs, ptsU, ptsV };
  }

  _convexHull(ptsU, ptsV, mapX, mapY) {
    const n = ptsU.length;
    if (n < 3) return [];
    const step = n > 240 ? Math.floor(n / 240) : 1;
    const pts = [];
    for (let i = 0; i < n; i += step) {
      pts.push({ x: mapX(ptsU[i]), y: mapY(ptsV[i]) });
    }
    pts.sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lower = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    }
    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  _resolveColors(prof, isMri) {
    if (isMri) {
      if (this.mriSeq === 't1') {
        return {
          fill: prof.t1Fill || prof.mriFill,
          stroke: prof.t1Stroke || prof.mriStroke,
        };
      }
      return { fill: prof.mriFill, stroke: prof.mriStroke };
    }
    // Authentic CT Windowing (Soft Tissue vs Lung vs Bone!)
    const t = prof.tissue || 'soft';
    if (this.ctWindow === 'lung') {
      if (t === 'lung') return { fill: 'rgba(84, 100, 122, 0.56)', stroke: 'rgba(206, 222, 240, 0.90)' };
      if (t === 'bone') return { fill: 'rgba(255, 255, 255, 0.96)', stroke: 'rgba(255, 255, 255, 1.0)' };
      return { fill: 'rgba(226, 234, 244, 0.86)', stroke: 'rgba(248, 250, 252, 0.92)' };
    }
    if (this.ctWindow === 'bone') {
      if (t === 'bone') return { fill: 'rgba(250, 252, 255, 0.98)', stroke: 'rgba(255, 255, 255, 1.0)' };
      return { fill: 'rgba(28, 34, 44, 0.42)', stroke: 'rgba(100, 116, 139, 0.36)' };
    }
    return { fill: prof.ctFill, stroke: prof.ctStroke };
  }

  render(axis = this.axis, pos = this.pos, selectedOrganId = this.selectedOrganId) {
    this.axis = axis;
    this.pos = pos;
    this.selectedOrganId = selectedOrganId;
    if (this.container.classList.contains('hidden')) return;

    const mm = axis === 'axial' ? Math.round((pos + 0.91) * 1000) : Math.round(pos * 1000);
    const levelInfo =
      axis === 'axial'
        ? this.atlasMod.getAxialAnatomicalLevel(pos)
        : axis === 'sagittal'
        ? { level: pos > 0.02 ? 'Left Paramedian Sagittal' : pos < -0.02 ? 'Right Paramedian Sagittal' : 'Mid-Sagittal Plane' }
        : { level: pos > 0.02 ? 'Anterior Coronal Plane' : pos < -0.02 ? 'Posterior Coronal Plane' : 'Mid-Coronal Plane' };

    this.mmBadge.textContent = axis === 'axial' ? `Height ${mm.toLocaleString()} mm` : `${axis.toUpperCase()} ${mm >= 0 ? '+' : ''}${mm} mm`;
    this.levelText.textContent = levelInfo.level;
    this.landmarksRow.style.display = axis === 'axial' ? 'flex' : 'none';

    // Highlight ONLY the single closest axial landmark chip!
    let bestBtn = null;
    let bestDist = 0.048;
    this.container.querySelectorAll('.rad-lm-btn').forEach((btn) => {
      btn.classList.remove('active');
      if (axis !== 'axial') return;
      const dist = Math.abs(parseFloat(btn.dataset.lmy) - pos);
      if (dist < bestDist) {
        bestDist = dist;
        bestBtn = btn;
      }
    });
    if (bestBtn) bestBtn.classList.add('active');

    const slicedOrgans = [];
    this.atlasMod.activeOrganGroups.forEach((group, organId) => {
      if (!group.visible) return;
      const entry = this._getOrganTriangles(organId, group);
      const res = this._intersectOrgan(entry, axis, pos);
      if (!res) return;
      const prof = RADIOLOGY_PROFILES[organId] || {
        ctFill: 'rgba(130,144,162,0.8)',
        ctStroke: 'rgba(200,214,230,0.85)',
        mriFill: 'rgba(136,152,172,0.8)',
        mriStroke: 'rgba(210,224,240,0.85)',
        tissue: 'soft',
        hu: '+45 HU',
        mri: 'Soft Tissue',
        zOrder: 4,
      };
      slicedOrgans.push({ organId, prof, ...res });
    });

    slicedOrgans.sort((a, b) => (a.prof.zOrder || 4) - (b.prof.zOrder || 4));

    const W = this.ctCanvas.width;
    const H = this.ctCanvas.height;
    let uCenter = 0, vCenter = 0, scale = 560;
    if (axis === 'axial') {
      uCenter = 0.0;
      vCenter = -0.01;
      scale = 540;
    } else if (axis === 'coronal') {
      uCenter = 0.0;
      vCenter = -0.18;
      scale = 115;
    } else {
      uCenter = -0.01;
      vCenter = -0.18;
      scale = 115;
    }

    const mapX = (u) => W * 0.5 + (u - uCenter) * scale;
    const mapY = (v) => H * 0.5 + (v - vCenter) * scale;

    this.hitRegions = [];

    const drawModality = (ctx, isMri) => {
      const isT1 = isMri && this.mriSeq === 't1';
      ctx.fillStyle = isMri ? '#04070d' : '#050609';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.065)';
      ctx.lineWidth = 1;
      for (let gx = 32; gx < W; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 32; gy < H; gy += 32) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

      // Authentic Anatomical Axial Body Wall, Rib Arcs & Vertebral Column Silhouette!
      if (axis === 'axial') {
        const isHead = pos > 0.66;
        const isNeck = pos > 0.54 && pos <= 0.66;
        const isThorax = pos >= 0.38 && pos <= 0.54;
        const rx = isHead ? 48 : isNeck ? 38 : 104;
        const ry = isHead ? 58 : isNeck ? 38 : 68;
        const cx = W * 0.5;
        const cy = H * 0.5 + 2;

        ctx.save();
        // Outer Subcutaneous Fat Rim (T1 = VERY bright white fat! T2 = moderate-bright; CT Bone = dim)
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = isMri
          ? (isT1 ? 'rgba(224, 234, 248, 0.30)' : 'rgba(164, 178, 200, 0.17)')
          : (this.ctWindow === 'bone' ? 'rgba(28, 34, 44, 0.25)' : 'rgba(55, 65, 78, 0.24)');
        ctx.fill();
        ctx.lineWidth = isT1 ? 4.2 : isMri ? 3.2 : 2.2;
        ctx.strokeStyle = isT1
          ? 'rgba(242, 248, 255, 0.62)'
          : isMri
          ? 'rgba(218, 228, 242, 0.34)'
          : 'rgba(140, 155, 174, 0.26)';
        ctx.stroke();

        // Inner body wall musculature ellipse
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx - 7, ry - 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = isMri ? 'rgba(28, 36, 50, 0.48)' : (this.ctWindow === 'bone' ? 'rgba(14, 18, 26, 0.62)' : 'rgba(42, 50, 62, 0.42)');
        ctx.fill();

        // Subtle Bilateral Costal Rib Arcs in Thorax Slices (bright white on CT & Bone Window!)
        if (isThorax) {
          const ribColor = isMri
            ? (isT1 ? 'rgba(150, 164, 184, 0.42)' : 'rgba(55, 68, 86, 0.55)')
            : (this.ctWindow === 'bone' ? 'rgba(255, 255, 255, 0.92)' : 'rgba(226, 236, 248, 0.68)');
          ctx.strokeStyle = ribColor;
          ctx.lineWidth = this.ctWindow === 'bone' && !isMri ? 3.2 : 2.4;
          [-1, 1].forEach((side) => {
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx - 11, ry - 11, 0, side > 0 ? -0.78 : Math.PI - 0.85, side > 0 ? 0.85 : Math.PI + 0.78);
            ctx.stroke();
          });
        }

        // Sculpted Posterior Vertebral Body + Pedicles + Spinous Process + CSF Spinal Canal!
        if (!isHead) {
          const vy = cy + ry * 0.44;
          const boneFill = isMri
            ? (isT1 ? 'rgba(176, 188, 206, 0.82)' : 'rgba(62, 74, 92, 0.82)')
            : (this.ctWindow === 'bone' ? 'rgba(252, 254, 255, 0.96)' : 'rgba(232, 240, 250, 0.86)');
          const boneStroke = isMri ? 'rgba(16, 22, 32, 0.95)' : 'rgba(255, 255, 255, 0.98)';

          // Posterior neural arch & spinous process
          ctx.beginPath();
          ctx.moveTo(cx - 10, vy + 4);
          ctx.lineTo(cx - 14, vy + 13);
          ctx.lineTo(cx, vy + 22);
          ctx.lineTo(cx + 14, vy + 13);
          ctx.lineTo(cx + 10, vy + 4);
          ctx.closePath();
          ctx.fillStyle = boneFill;
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = boneStroke;
          ctx.stroke();

          // Vertebral body ellipse
          ctx.beginPath();
          ctx.ellipse(cx, vy, 12.5, 9.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = boneFill;
          ctx.fill();
          ctx.stroke();

          // Spinal Canal CSF Halo (BRIGHT WHITE on T2 MRI · DARK on T1 MRI!)
          ctx.beginPath();
          ctx.ellipse(cx, vy + 11.5, 5.2, 4.2, 0, 0, Math.PI * 2);
          ctx.fillStyle = isMri
            ? (isT1 ? 'rgba(14, 20, 30, 0.96)' : 'rgba(236, 246, 255, 0.95)')
            : 'rgba(26, 34, 46, 0.88)';
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw EVERY Real Sliced NIH Visible Human CT Organ!
      const placedLabels = [];
      for (const item of slicedOrgans) {
        const { organId, prof, segs, ptsU, ptsV } = item;
        const isSel = organId === this.selectedOrganId;
        const isHov = organId === this.hoveredOrganId;

        let minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
        let sumX = 0, sumY = 0;
        for (let i = 0; i < ptsU.length; i++) {
          const px = mapX(ptsU[i]);
          const py = mapY(ptsV[i]);
          if (px < minPx) minPx = px;
          if (px > maxPx) maxPx = px;
          if (py < minPy) minPy = py;
          if (py > maxPy) maxPy = py;
          sumX += px;
          sumY += py;
        }
        const cx = sumX / ptsU.length;
        const cy = sumY / ptsU.length;

        if (!isMri) {
          this.hitRegions.push({ organId, cx, cy, minPx, maxPx, minPy, maxPy });
        }

        const cols = this._resolveColors(prof, isMri);
        const hull = this._convexHull(ptsU, ptsV, mapX, mapY);
        if (hull.length >= 3) {
          ctx.beginPath();
          ctx.moveTo(hull[0].x, hull[0].y);
          for (let k = 1; k < hull.length; k++) ctx.lineTo(hull[k].x, hull[k].y);
          ctx.closePath();
          ctx.fillStyle = isSel
            ? 'rgba(14, 165, 233, 0.44)'
            : isHov
            ? 'rgba(56, 189, 248, 0.28)'
            : cols.fill;
          ctx.fill();
        }

        ctx.beginPath();
        for (let i = 0; i < segs.length; i += 4) {
          ctx.moveTo(mapX(segs[i]), mapY(segs[i + 1]));
          ctx.lineTo(mapX(segs[i + 2]), mapY(segs[i + 3]));
        }
        ctx.lineWidth = isSel ? 2.2 : isHov ? 1.8 : 1.15;
        ctx.strokeStyle = isSel ? '#38bdf8' : isHov ? '#7dd3fc' : cols.stroke;
        ctx.stroke();

        if (this.showSliceLabels && organId !== 'skin_shell' && NIH_ORGANS[organId]) {
          const shortName = NIH_ORGANS[organId].name.replace(/\s*\(.*?\)/g, '');
          placedLabels.push({ organId, text: shortName, ax: cx, ay: cy, x: cx, y: cy, isSel, isHov });
        }
      }

      // Multi-Pass Non-Overlapping Label Solver with Subtle Leader Ticks!
      if (this.showSliceLabels && placedLabels.length) {
        ctx.font = '600 9.2px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        placedLabels.forEach((lb) => {
          lb.w = ctx.measureText(lb.text).width + 9;
          lb.h = 13.5;
          lb.x = Math.max(lb.w * 0.5 + 16, Math.min(W - lb.w * 0.5 - 16, lb.ax));
          lb.y = Math.max(22, Math.min(H - 18, lb.ay));
        });
        // 5-pass pairwise bounding-box separation so labels NEVER overlap (fixes Sternum vs Heart!)
        for (let pass = 0; pass < 5; pass++) {
          for (let i = 0; i < placedLabels.length; i++) {
            for (let j = i + 1; j < placedLabels.length; j++) {
              const a = placedLabels[i], b = placedLabels[j];
              const ox = (a.w + b.w) * 0.5 + 4 - Math.abs(a.x - b.x);
              const oy = (a.h + b.h) * 0.5 + 3 - Math.abs(a.y - b.y);
              if (ox > 0 && oy > 0) {
                const dirY = a.y <= b.y ? -1 : 1;
                a.y = Math.max(20, Math.min(H - 17, a.y + dirY * (oy * 0.55)));
                b.y = Math.max(20, Math.min(H - 17, b.y - dirY * (oy * 0.55)));
                const dirX = a.x <= b.x ? -1 : 1;
                a.x = Math.max(a.w * 0.5 + 16, Math.min(W - a.w * 0.5 - 16, a.x + dirX * 4));
                b.x = Math.max(b.w * 0.5 + 16, Math.min(W - b.w * 0.5 - 16, b.x - dirX * 4));
              }
            }
          }
        }
        for (const lb of placedLabels) {
          if (Math.hypot(lb.x - lb.ax, lb.y - lb.ay) > 10) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(lb.x, lb.y);
            ctx.lineTo(lb.ax, lb.ay);
            ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(lb.ax, lb.ay, 2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = lb.isSel || lb.isHov ? 'rgba(2, 132, 199, 0.94)' : 'rgba(9, 14, 24, 0.84)';
          ctx.fillRect(lb.x - lb.w * 0.5, lb.y - lb.h * 0.5, lb.w, lb.h);
          ctx.strokeStyle = lb.isSel || lb.isHov ? 'rgba(125, 211, 252, 0.9)' : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 0.7;
          ctx.strokeRect(lb.x - lb.w * 0.5, lb.y - lb.h * 0.5, lb.w, lb.h);
          ctx.fillStyle = lb.isSel || lb.isHov ? '#ffffff' : '#e2e8f0';
          ctx.fillText(lb.text, lb.x, lb.y + 0.4);
        }
      }

      // Standard Hospital Radiological Orientation Markers (A/P/R/L or S/I/R/L)
      ctx.font = '700 9.5px JetBrains Mono, monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.74)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (axis === 'axial') {
        ctx.fillText('A', W * 0.5, 10);
        ctx.fillText('P', W * 0.5, H - 9);
        ctx.fillText('R', 10, H * 0.5);
        ctx.fillText('L', W - 10, H * 0.5);
      } else if (axis === 'coronal') {
        ctx.fillText('S', W * 0.5, 10);
        ctx.fillText('I', W * 0.5, H - 9);
        ctx.fillText('R', 10, H * 0.5);
        ctx.fillText('L', W - 10, H * 0.5);
      } else {
        ctx.fillText('S', W * 0.5, 10);
        ctx.fillText('I', W * 0.5, H - 9);
        ctx.fillText('A', 10, H * 0.5);
        ctx.fillText('P', W - 10, H * 0.5);
      }
    };

    drawModality(this.ctCtx, false);
    drawModality(this.mriCtx, true);

    // Refresh spotter target if current slice no longer contains previous target!
    if (this.spotterActive) {
      const visibleIds = this.hitRegions.map((h) => h.organId);
      if (!this.spotterTargetId || !visibleIds.includes(this.spotterTargetId)) {
        this._pickNewSpotterTarget();
      } else {
        this._renderSpotterBar();
      }
    }

    const focusId = this.hoveredOrganId || this.selectedOrganId;
    if (!this.spotterActive && focusId && NIH_ORGANS[focusId]) {
      const meta = NIH_ORGANS[focusId];
      const prof = RADIOLOGY_PROFILES[focusId];
      const dd = prof?.deepDive;
      const info = lookupStructureInfo(meta.name, meta.summary);
      this.footer.innerHTML = `
        <div class="rad-focus-row">
          <div class="rad-focus-info">
            <strong>${meta.name}</strong>
            <span class="rad-hu-pill">${prof?.hu || '+45 HU'}</span>
            <span class="rad-mri-pill">${prof?.mri || 'Soft Tissue'}</span>
            <div class="rad-focus-fn">${info.shortFn}</div>
          </div>
          ${dd ? `<button class="btn btn-primary rad-dd-btn" id="radDeepDiveBtn">Open ${dd.label} →</button>` : ''}
        </div>
      `;
      const ddBtn = this.footer.querySelector('#radDeepDiveBtn');
      if (ddBtn && this.callbacks.onDeepDive) {
        ddBtn.addEventListener('click', () => this.callbacks.onDeepDive(focusId, dd));
      }
    } else {
      const names = slicedOrgans
        .filter((s) => s.organId !== 'skin_shell' && NIH_ORGANS[s.organId])
        .map((s) => NIH_ORGANS[s.organId].name.replace(/\s*\(.*?\)/g, ''));
      this.footer.innerHTML = names.length
        ? `<span class="rad-foot-hint"><strong>Visible in this slice (${names.length}):</strong> ${names.join(' · ')} — scroll wheel to step slices or click any organ!</span>`
        : `<span class="rad-foot-hint">Scroll mouse wheel or slide to Thoracic (T8), Abdominal (T12 / L1), or Pelvic (L4) levels.</span>`;
    }
  }
}
