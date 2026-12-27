import * as THREE from 'three';
import { NIH_ORGANS } from '../data/nihCatalog.js?v=14';
import { lookupStructureInfo } from '../data/structureFunctions.js?v=40';

/**
 * Authentic Hospital CT (Hounsfield Units + Soft/Lung/Bone Windowing) & T2/T1/STIR Whole-Body MRI Tissue Profiles
 * + Deep-Dive Organ Lab Mapping (click any organ in 3D or CT/MRI -> zoom & launch its close-up interactive lab!)
 */
export const RADIOLOGY_PROFILES = {
  skin_shell:       { ctFill: 'rgba(58,66,78,0.42)',    ctStroke: 'rgba(130,145,165,0.55)', mriFill: 'rgba(135,148,168,0.34)', mriStroke: 'rgba(226,232,240,0.68)', t1Fill: 'rgba(226,232,242,0.52)', t1Stroke: 'rgba(248,250,252,0.85)', stirFill: 'rgba(18,24,34,0.32)',    stirStroke: 'rgba(84,98,118,0.45)',  tissue: 'fat',   hu: '-100 HU (Subcut. Fat)', mri: 'T2 Mod · T1 Bright Fat · STIR Dark Fat', zOrder: 0 },
  lung:             { ctFill: 'rgba(10,14,22,0.92)',    ctStroke: 'rgba(120,136,158,0.58)', mriFill: 'rgba(6,9,15,0.94)',      mriStroke: 'rgba(95,112,135,0.50)',  t1Fill: 'rgba(6,9,15,0.94)',      t1Stroke: 'rgba(95,112,135,0.50)',  stirFill: 'rgba(5,8,14,0.95)',      stirStroke: 'rgba(80,96,118,0.48)',  tissue: 'lung',  hu: '-800 HU (Air-Filled)',  mri: 'Signal Void (Air)',    zOrder: 2, deepDive: { label: 'Breathing & Alveoli', mode: 'physio', sub: 'chemical', chemSub: 'gas_exchange' } },
  trachea:          { ctFill: 'rgba(4,7,12,0.96)',      ctStroke: 'rgba(205,218,232,0.88)', mriFill: 'rgba(4,7,12,0.96)',      mriStroke: 'rgba(148,163,184,0.75)', t1Fill: 'rgba(4,7,12,0.96)',      t1Stroke: 'rgba(148,163,184,0.75)', stirFill: 'rgba(4,7,12,0.96)',      stirStroke: 'rgba(138,154,174,0.70)',tissue: 'lung',  hu: '-980 HU (Airway)',      mri: 'Signal Void Lumen',    zOrder: 6, deepDive: { label: 'Breathing & Alveoli', mode: 'physio', sub: 'chemical', chemSub: 'gas_exchange' } },
  larynx:           { ctFill: 'rgba(12,16,24,0.90)',    ctStroke: 'rgba(215,226,238,0.88)', mriFill: 'rgba(28,36,48,0.86)',    mriStroke: 'rgba(165,180,198,0.78)', t1Fill: 'rgba(32,40,54,0.86)',    t1Stroke: 'rgba(165,180,198,0.78)', stirFill: 'rgba(42,54,70,0.84)',    stirStroke: 'rgba(160,176,196,0.72)',tissue: 'lung',  hu: '-850 HU / +120 HU Cart.', mri: 'Airway Void + Cartilage', zOrder: 6, deepDive: { label: 'Nose, Throat & ENT', mode: 'skin_hand', sub: 'nose_mouth' } },
  heart:            { ctFill: 'rgba(196,208,222,0.84)', ctStroke: 'rgba(241,245,249,0.92)', mriFill: 'rgba(92,106,126,0.86)',  mriStroke: 'rgba(203,213,225,0.85)', t1Fill: 'rgba(124,138,158,0.86)', t1Stroke: 'rgba(215,225,238,0.86)', stirFill: 'rgba(116,134,158,0.86)', stirStroke: 'rgba(205,220,238,0.84)',tissue: 'soft',  hu: '+55 HU (+220 IV Contrast)', mri: 'Dark Flow Void + Myocardium', zOrder: 5, deepDive: { label: 'Heart ECG & Valves', mode: 'blood', viewMode: 'ecg_valves' } },
  blood_vasculature:{ ctFill: 'rgba(232,240,250,0.90)', ctStroke: 'rgba(255,255,255,0.96)', mriFill: 'rgba(24,32,46,0.90)',    mriStroke: 'rgba(186,204,226,0.82)', t1Fill: 'rgba(30,38,52,0.90)',    t1Stroke: 'rgba(186,204,226,0.82)', stirFill: 'rgba(206,224,246,0.90)', stirStroke: 'rgba(244,250,255,0.95)',tissue: 'soft',  hu: '+240 HU (Contrast Aorta)', mri: 'Flow Void (T1/T2) · Bright Angio STIR', zOrder: 7, deepDive: { label: 'Full-Body Blood Flow', mode: 'blood', viewMode: 'circulation' } },
  liver:            { ctFill: 'rgba(148,160,176,0.84)', ctStroke: 'rgba(203,213,225,0.86)', mriFill: 'rgba(84,96,114,0.86)',   mriStroke: 'rgba(160,176,196,0.82)', t1Fill: 'rgba(154,166,184,0.86)', t1Stroke: 'rgba(214,226,240,0.88)', stirFill: 'rgba(72,84,102,0.86)',   stirStroke: 'rgba(154,170,192,0.80)',tissue: 'soft',  hu: '+60 HU (Parenchyma)',    mri: 'T2/STIR Low-Int · T1 Brighter than Spleen', zOrder: 3, deepDive: { label: 'Liver, Bile & Lobule', mode: 'physio', sub: 'digestive', digestSub: 'liver_bile' } },
  spleen:           { ctFill: 'rgba(134,148,165,0.84)', ctStroke: 'rgba(198,210,225,0.86)', mriFill: 'rgba(154,168,188,0.86)', mriStroke: 'rgba(218,228,240,0.86)', t1Fill: 'rgba(96,108,126,0.86)',  t1Stroke: 'rgba(176,190,208,0.84)', stirFill: 'rgba(186,204,226,0.90)', stirStroke: 'rgba(236,245,255,0.92)',tissue: 'soft',  hu: '+50 HU (Soft Tissue)',   mri: 'T2/STIR Brighter than Liver · T1 Darker', zOrder: 4, deepDive: { label: 'Immune & Lymphatic', mode: 'physio', sub: 'endo_immune', eiSub: 'immune' } },
  pancreas:         { ctFill: 'rgba(128,142,158,0.85)', ctStroke: 'rgba(195,208,222,0.88)', mriFill: 'rgba(132,146,166,0.86)', mriStroke: 'rgba(205,218,234,0.85)', t1Fill: 'rgba(162,174,192,0.86)', t1Stroke: 'rgba(220,232,244,0.88)', stirFill: 'rgba(122,138,160,0.86)', stirStroke: 'rgba(198,214,234,0.84)',tissue: 'soft',  hu: '+45 HU (Retroperitoneal)', mri: 'T1 Bright Acinar Protein', zOrder: 5, deepDive: { label: 'Endocrine & Islets', mode: 'physio', sub: 'endo_immune', eiSub: 'endocrine' } },
  kidney_left:      { ctFill: 'rgba(164,178,196,0.86)', ctStroke: 'rgba(226,236,246,0.90)', mriFill: 'rgba(176,192,212,0.86)', mriStroke: 'rgba(235,244,252,0.92)', t1Fill: 'rgba(118,132,150,0.86)', t1Stroke: 'rgba(194,208,226,0.86)', stirFill: 'rgba(226,240,255,0.94)', stirStroke: 'rgba(255,255,255,0.98)',tissue: 'fluid', hu: '+35 to +140 HU (Cortex)', mri: 'T2/STIR Hyperintense · T1 Corticomedullary', zOrder: 5, deepDive: { label: 'Kidney & Nephron Lab', mode: 'physio', sub: 'digestive', digestSub: 'renal_urinary' } },
  kidney_right:     { ctFill: 'rgba(164,178,196,0.86)', ctStroke: 'rgba(226,236,246,0.90)', mriFill: 'rgba(176,192,212,0.86)', mriStroke: 'rgba(235,244,252,0.92)', t1Fill: 'rgba(118,132,150,0.86)', t1Stroke: 'rgba(194,208,226,0.86)', stirFill: 'rgba(226,240,255,0.94)', stirStroke: 'rgba(255,255,255,0.98)',tissue: 'fluid', hu: '+35 to +140 HU (Cortex)', mri: 'T2/STIR Hyperintense · T1 Corticomedullary', zOrder: 5, deepDive: { label: 'Kidney & Nephron Lab', mode: 'physio', sub: 'digestive', digestSub: 'renal_urinary' } },
  small_intestine:  { ctFill: 'rgba(98,110,126,0.74)',  ctStroke: 'rgba(168,182,198,0.78)', mriFill: 'rgba(138,154,174,0.76)', mriStroke: 'rgba(212,224,238,0.80)', t1Fill: 'rgba(72,84,100,0.76)',   t1Stroke: 'rgba(154,168,186,0.78)', stirFill: 'rgba(148,166,188,0.78)', stirStroke: 'rgba(214,228,244,0.82)',tissue: 'soft',  hu: '+25 HU (Loops + Gas)',   mri: 'T2/STIR Bright Fluid · T1 Dark Lumen', zOrder: 3, deepDive: { label: 'Eating & GI Tract', mode: 'physio', sub: 'digestive', digestSub: 'gi_tract' } },
  large_intestine:  { ctFill: 'rgba(84,96,112,0.76)',   ctStroke: 'rgba(156,170,188,0.80)', mriFill: 'rgba(116,130,148,0.78)', mriStroke: 'rgba(195,208,224,0.82)', t1Fill: 'rgba(66,78,94,0.78)',    t1Stroke: 'rgba(148,162,180,0.78)', stirFill: 'rgba(104,120,142,0.78)', stirStroke: 'rgba(188,204,222,0.80)',tissue: 'soft',  hu: '-200 to +30 HU (Haustra)', mri: 'Mottled Gas & Fluid', zOrder: 3, deepDive: { label: 'Eating & GI Tract', mode: 'physio', sub: 'digestive', digestSub: 'gi_tract' } },
  urinary_bladder:  { ctFill: 'rgba(72,84,100,0.86)',   ctStroke: 'rgba(164,178,196,0.85)', mriFill: 'rgba(234,244,255,0.94)', mriStroke: 'rgba(255,255,255,0.98)', t1Fill: 'rgba(26,34,48,0.92)',    t1Stroke: 'rgba(148,163,184,0.78)', stirFill: 'rgba(246,251,255,0.98)', stirStroke: 'rgba(255,255,255,1.00)',tissue: 'fluid', hu: '+10 HU (Hypodense Urine)', mri: 'T2/STIR Beacon White · T1 Dark Urine', zOrder: 6, deepDive: { label: 'Kidney & Bladder Lab', mode: 'physio', sub: 'digestive', digestSub: 'renal_urinary' } },
  prostate:         { ctFill: 'rgba(122,135,152,0.86)', ctStroke: 'rgba(190,204,220,0.88)', mriFill: 'rgba(168,184,204,0.86)', mriStroke: 'rgba(228,238,248,0.88)', t1Fill: 'rgba(114,126,144,0.86)', t1Stroke: 'rgba(186,200,218,0.85)', stirFill: 'rgba(176,194,216,0.88)', stirStroke: 'rgba(234,244,254,0.90)',tissue: 'soft',  hu: '+40 HU (Glandular)',     mri: 'T2 Bright Peripheral Zone', zOrder: 6, deepDive: { label: 'Male Repro Lab', mode: 'skin_hand', sub: 'male_repro' } },
  uterus:           { ctFill: 'rgba(132,146,162,0.86)', ctStroke: 'rgba(198,210,224,0.88)', mriFill: 'rgba(178,192,212,0.86)', mriStroke: 'rgba(236,244,252,0.90)', t1Fill: 'rgba(118,130,148,0.86)', t1Stroke: 'rgba(188,202,220,0.86)', stirFill: 'rgba(194,210,232,0.90)', stirStroke: 'rgba(242,248,255,0.92)',tissue: 'soft',  hu: '+45 HU (Myometrium)',    mri: 'T2 Zonal Anatomy (Bright Endo)', zOrder: 6, deepDive: { label: 'Female Repro Lab', mode: 'skin_hand', sub: 'female_repro' } },
  ovary:            { ctFill: 'rgba(116,130,146,0.86)', ctStroke: 'rgba(188,202,218,0.88)', mriFill: 'rgba(196,210,228,0.88)', mriStroke: 'rgba(240,248,255,0.92)', t1Fill: 'rgba(94,106,124,0.86)',  t1Stroke: 'rgba(170,184,202,0.85)', stirFill: 'rgba(222,238,255,0.92)', stirStroke: 'rgba(255,255,255,0.96)',tissue: 'fluid', hu: '+30 HU (Follicles)',     mri: 'T2/STIR Bright Follicles · T1 Dark', zOrder: 6, deepDive: { label: 'Fertilization & Embryo', mode: 'skin_hand', sub: 'embryology' } },
  thymus:           { ctFill: 'rgba(112,126,144,0.82)', ctStroke: 'rgba(182,196,214,0.85)', mriFill: 'rgba(148,162,182,0.84)', mriStroke: 'rgba(212,224,238,0.86)', t1Fill: 'rgba(128,142,162,0.84)', t1Stroke: 'rgba(196,210,226,0.84)', stirFill: 'rgba(136,152,174,0.84)', stirStroke: 'rgba(206,220,238,0.85)',tissue: 'soft',  hu: '+30 HU (Ant. Mediastinum)', mri: 'Intermediate T1/T2',     zOrder: 5, deepDive: { label: 'Immune & Thymus Lab', mode: 'physio', sub: 'endo_immune', eiSub: 'immune' } },
  brain:            { ctFill: 'rgba(136,148,164,0.88)', ctStroke: 'rgba(232,240,248,0.92)', mriFill: 'rgba(176,190,208,0.88)', mriStroke: 'rgba(244,248,255,0.96)', t1Fill: 'rgba(164,176,194,0.88)', t1Stroke: 'rgba(214,224,238,0.88)', stirFill: 'rgba(196,214,236,0.90)', stirStroke: 'rgba(250,253,255,0.98)',tissue: 'soft',  hu: '+35 HU (Grey/White Matter)', mri: 'T2/STIR Bright CSF · T1 Dark CSF', zOrder: 5, deepDive: { label: '3D Brain & Cranial Nerves', mode: 'nervous' } },
  spinal_cord:      { ctFill: 'rgba(176,188,204,0.90)', ctStroke: 'rgba(245,250,255,0.95)', mriFill: 'rgba(234,244,255,0.95)', mriStroke: 'rgba(255,255,255,0.98)', t1Fill: 'rgba(54,64,80,0.92)',    t1Stroke: 'rgba(148,163,184,0.80)', stirFill: 'rgba(242,249,255,0.97)', stirStroke: 'rgba(255,255,255,1.00)',tissue: 'fluid', hu: '+35 HU + Vertebral Canal', mri: 'T2/STIR Bright CSF Halo · T1 Dark CSF', zOrder: 8, deepDive: { label: 'Brain & Spinal Cord', mode: 'nervous' } },
  sternum:          { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    stirFill: 'rgba(26,34,46,0.94)',    stirStroke: 'rgba(116,132,154,0.72)',tissue: 'bone',  hu: '+850 HU (Cortical Bone)', mri: 'Dark Cortex · T1 Bright Fatty Marrow · STIR Dark', zOrder: 8, deepDive: { label: '206-Bone Skeleton', mode: 'skeleton' } },
  pelvis:           { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    stirFill: 'rgba(26,34,46,0.94)',    stirStroke: 'rgba(116,132,154,0.72)',tissue: 'bone',  hu: '+900 HU (Cortical Bone)', mri: 'Dark Cortex · T1 Bright Marrow · STIR Suppressed', zOrder: 8, deepDive: { label: 'Spine & Pelvis Lab', mode: 'skeleton' } },
  knee_left:        { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    stirFill: 'rgba(26,34,46,0.94)',    stirStroke: 'rgba(116,132,154,0.72)',tissue: 'bone',  hu: '+950 HU (Femur/Tibia)',   mri: 'Dark Cortex · T1 Bright Marrow · STIR Dark', zOrder: 8, deepDive: { label: 'Leg & Knee Mechanics', mode: 'physio', sub: 'muscle' } },
  knee_right:       { ctFill: 'rgba(244,248,255,0.96)', ctStroke: 'rgba(255,255,255,1.00)', mriFill: 'rgba(38,48,62,0.92)',    mriStroke: 'rgba(196,210,228,0.82)', t1Fill: 'rgba(182,194,210,0.88)', t1Stroke: 'rgba(38,48,62,0.95)',    stirFill: 'rgba(26,34,46,0.94)',    stirStroke: 'rgba(116,132,154,0.72)',tissue: 'bone',  hu: '+950 HU (Femur/Tibia)',   mri: 'Dark Cortex · T1 Bright Marrow · STIR Dark', zOrder: 8, deepDive: { label: 'Leg & Knee Mechanics', mode: 'physio', sub: 'muscle' } },
};

/**
 * 100% REAL Clinical Hospital Radiographs (Verified Public Domain CC0 & CC-BY Wikimedia Commons Archive!)
 */
export const REAL_HOSPITAL_XRAYS = {
  full_body: {
    label: 'Full Body (Lodox)',
    tag: 'REAL FULL-BODY LODOX TRAUMA RADIOGRAPH · HEAD TO TOE (CC BY 2.0)',
    badge: 'REAL LODOX · FULL BODY',
    level: 'Whole-Body Digital Radiograph · Bilateral Femur Fractures',
    url: 'https://upload.wikimedia.org/wikipedia/commons/9/92/Whole_body_radiograph_in_trauma.jpg',
    credit: 'Real Clinical Lodox Statscan Radiograph · Wikimedia Commons (CC BY 2.0)',
    report: '<strong>Real Hospital Lodox Whole-Body Scout:</strong> Complete head-to-toe radiograph showing skull, cervical/thoracic/lumbar spine, ribcage, lungs, cardiac shadow, pelvis &amp; <strong>bilateral displaced mid-shaft femur fractures</strong> (massive thigh hemorrhage risk → ATLS resuscitation + Thomas traction splint!). Zoom up to 300% or click <strong>⤢ Full</strong> to inspect every cortex.',
  },
  normal: {
    label: 'Normal PA CXR',
    tag: 'REAL NORMAL PA ERECT CHEST X-RAY · HOSPITAL FILM (CC0 PUBLIC DOMAIN)',
    badge: 'REAL PA CXR · NORMAL',
    level: 'Normal Chest Radiograph · Clear Lungs & Sharp Angles',
    url: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Normal_posteroanterior_%28PA%29_chest_radiograph_%28X-ray%29.jpg',
    credit: 'Mikael Häggström, MD · Wikimedia Commons (CC0 Public Domain)',
    report: '<strong>ABCDE Normal Report:</strong> <b>A</b> Midline trachea &amp; carina · <b>B</b> Clear radiolucent lungs with crisp costophrenic angles · <b>C</b> Normal cardiothoracic ratio (CTR &lt; 0.50) &amp; crisp aortic knuckle · <b>D</b> Smooth right dome slightly higher than left (liver) + left gastric bubble · <b>E</b> Intact clavicles, ribs &amp; humeri.',
  },
  cxr_lateral: {
    label: 'Lateral CXR',
    tag: 'REAL LATERAL CHEST X-RAY · RETROSTERNAL & RETRO-CARDIAC SPACES (CC BY-SA)',
    badge: 'REAL LATERAL CXR',
    level: 'Left Lateral Projection · Spine Sign & Retrosternal Airspace',
    url: 'https://upload.wikimedia.org/wikipedia/commons/2/22/Chest_x-ray_-_lateral_view.jpg',
    credit: 'Wikimedia Commons Clinical Archive (CC BY-SA 3.0)',
    report: '<strong>Lateral CXR Checklist:</strong> Check dark <strong>retrosternal airspace</strong> (lost in anterior mediastinal mass), normal <strong>Spine Sign</strong> (vertebrae become darker moving downward — whitening lower spine = occult lower-lobe pneumonia!), and posterior costophrenic sulci for small pleural effusions.',
  },
  pneumothorax: {
    label: 'Pneumothorax',
    tag: 'REAL CLINICAL CHEST X-RAY · PNEUMOTHORAX (CC BY 4.0)',
    badge: 'REAL CXR · PNEUMOTHORAX',
    level: 'Collapsed Lung Visceral Pleural Edge + Absent Markings',
    url: 'https://upload.wikimedia.org/wikipedia/commons/9/9f/Chest_X-ray_of_pneumothorax.png',
    annotatedUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5a/X-ray_of_pneumothorax_signs.jpg',
    credit: 'Wikimedia Commons Clinical Archive (CC BY 4.0 / CC BY-SA 3.0)',
    report: '<strong>OSCE Emergency Signs:</strong> Crisp white <strong>visceral pleural line</strong> separated from chest wall with jet-black peripheral air space and <strong>absent lung markings</strong> beyond the edge. Click <strong>Annotated Film</strong> to view labeled radiological signs, or <strong>Invert</strong> to make the pleural edge pop!',
  },
  effusion: {
    label: 'Pleural Effusion',
    tag: 'REAL CLINICAL CHEST X-RAY · PLEURAL EFFUSION MENISCUS (CC BY-SA 3.0)',
    badge: 'REAL CXR · EFFUSION',
    level: 'Dense Basal Opacity + Blunted Costophrenic Angle',
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/ff/Effusion.png',
    credit: 'Wikimedia Commons Clinical Archive (CC BY-SA 3.0)',
    report: '<strong>OSCE Findings:</strong> Dense homogeneous fluid opacity tracking up the lateral chest wall with a classic <strong>concave meniscus sign</strong> and blunted costophrenic angle. Differentiate Transudate vs Exudate using <strong>Light’s Criteria</strong> (pleural/serum protein &gt; 0.5 or LDH &gt; 0.6).',
  },
  cardiomegaly: {
    label: 'Heart Failure / CHF',
    tag: 'REAL CLINICAL CHEST X-RAY · CARDIOMEGALY & KERLEY B LINES (CC0)',
    badge: 'REAL CXR · CHF / CTR >0.5',
    level: 'Congestive Heart Failure · Kerley B Septal Lines',
    url: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Chest_radiograph_of_a_lung_with_Kerley_B_lines.jpg',
    annotatedUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5f/Chest_radiograph_with_signs_of_congestive_heart_failure_-_annotated.jpg',
    credit: 'Mikael Häggström, MD · Wikimedia Commons (CC0 Public Domain)',
    report: '<strong>Heart Failure "ABCDE":</strong> <b>A</b> Alveolar perihilar edema · <b>B</b> Horizontal <strong>Kerley B</strong> septal lines at lung periphery · <b>C</b> <strong>Cardiomegaly (CTR &gt; 0.50)</strong> · <b>D</b> Upper-lobe venous Diversion · <b>E</b> Pleural Effusions. Click <strong>Annotated Film</strong> to highlight every sign directly on the scan!',
  },
  pneumonia: {
    label: 'Pneumonia',
    tag: 'REAL CLINICAL CHEST X-RAY · PNEUMONIA CONSOLIDATION (CC0)',
    badge: 'REAL CXR · PNEUMONIA',
    level: 'Patchy Alveolar Consolidation & Airspace Opacities',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/77/Viral_pneumonia_X-ray_L.jpg',
    credit: 'Wikimedia Commons Clinical Archive (CC0 Public Domain)',
    report: '<strong>OSCE Findings:</strong> Patchy alveolar airspace consolidation with silhouette effacement and air bronchograms. Stratify hospital admission severity with <strong>CURB-65</strong> (Confusion, Urea &gt;7, RR ≥30, BP &lt;90/60, Age ≥65).',
  },
  axr_sbo: {
    label: 'AXR · SBO',
    tag: 'REAL CLINICAL ABDOMINAL X-RAY · SMALL BOWEL OBSTRUCTION (CC BY-SA 3.0)',
    badge: 'REAL AXR · SBO (>3 cm)',
    level: 'Central Dilated Loops + Valvulae Conniventes',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/76/Ileus2.png',
    credit: 'Wikimedia Commons Clinical Archive (CC BY-SA 3.0)',
    report: '<strong>3-6-9 Rule (SBO):</strong> Central dilated small bowel loops (&gt;3 cm) with full-width transverse <strong>Valvulae Conniventes</strong> ("concertina sign") &amp; paucity of distal gas. Top causes: post-op adhesions &amp; hernias. Initial care: <strong>"Drip &amp; Suck"</strong> (NBM, IV fluids, NG tube).',
  },
  axr_perf: {
    label: 'AXR · Free Air',
    tag: 'REAL EMERGENCY X-RAY · PNEUMOPERITONEUM FREE AIR (CC BY-SA 3.0)',
    badge: 'REAL FILM · FREE AIR!',
    level: 'Subdiaphragmatic Free Air Crescent · Perforated Viscus',
    url: 'https://upload.wikimedia.org/wikipedia/commons/6/62/20-01-Bettlunge_freie_Luft_Anastomoseninsuffizienz.png',
    credit: 'Wikimedia Commons Clinical Archive (CC BY-SA 3.0)',
    report: '<strong>Surgical Emergency:</strong> Crisp dark crescent of <strong>Pneumoperitoneum (Free Subdiaphragmatic Air)</strong> beneath the hemidiaphragms separating diaphragm from liver → Perforated Peptic Ulcer / Bowel Perforation. Urgent NBM, IV fluids, broad-spectrum IV antibiotics &amp; surgical review!',
  },
};

/**
 * 100% REAL Clinical Hospital CT & MRI Reference Scans (Verified Wikimedia Commons CC0 / CC-BY Archive!)
 */
export const REAL_HOSPITAL_CT_MRI = {
  ct_angio_3d: {
    label: '3D CT Angio (360°)',
    tag: 'REAL 360° VOLUME-RENDERED ABDOMINAL & PELVIC CT ANGIOGRAPHY (CC0)',
    badge: 'REAL 3D CT VRT · 360°',
    level: 'Abdominal Aorta · Renal Arteries · Common Iliac Bifurcation (L4)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/4/4e/Volume_rendered_CT_scan_of_abdominal_and_pelvic_blood_vessels.gif',
    credit: 'Mikael Häggström, MD · Wikimedia Commons (CC0 Public Domain)',
    report: '<strong>Real 360° 3D CT Angiography (VRT):</strong> High-resolution IV contrast CT volume rendering rotating 360° to show the <strong>Abdominal Aorta, Celiac/SMA, Bilateral Renal Arteries, L4 Iliac Bifurcation &amp; Femoral Vessels</strong> — gold standard for AAA &amp; vascular surgery planning!',
  },
  ct_thorax_3d: {
    label: '3D Thorax CT',
    tag: 'REAL 3D VOLUME-RENDERED THORAX CT · HEART, AORTA & RIBCAGE (CC0)',
    badge: 'REAL 3D THORAX CT',
    level: 'Cardiothoracic Great Vessels, Ribcage & Pulmonary Trunk',
    url: 'https://upload.wikimedia.org/wikipedia/commons/b/bd/3D_CT_of_thorax.jpg',
    annotatedUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/ef/3D_CT_of_thorax%2C_annotated.jpg',
    annotLabel: 'Annotated CT',
    credit: 'Mikael Häggström, MD · Wikimedia Commons (CC0 Public Domain)',
    report: '<strong>Real 3D Chest CT Volume Render:</strong> Inspect the anterior ribcage, aortic arch, pulmonary arteries &amp; cardiac chambers. Click <strong>Annotated CT</strong> above to toggle Mikael Häggström’s labeled clinical guide!',
  },
  ct_pulm: {
    label: 'Chest CTPA',
    tag: 'REAL CONTRAST CHEST CT · PULMONARY VESSELS & MEDIASTINUM (CC0)',
    badge: 'REAL CHEST CTPA',
    level: 'Pulmonary Arterial Tree & Thoracic Vasculature (PE Protocol)',
    url: 'https://upload.wikimedia.org/wikipedia/commons/3/36/Computed_tomograph_of_pulmonary_vessels.jpg',
    credit: 'Mikael Häggström, MD · Wikimedia Commons (CC0 Public Domain)',
    report: '<strong>CT Pulmonary Angiogram (CTPA):</strong> IV iodinated contrast illuminates the main, lobar, and segmental pulmonary arteries — #1 diagnostic test for acute <strong>Pulmonary Embolism (PE)</strong> (look for dark intraluminal filling defects!).',
  },
  ct_brain: {
    label: 'Brain CT Stack',
    tag: 'REAL AXIAL NON-CONTRAST BRAIN CT · BASE TO VERTEX STACK (CC0)',
    badge: 'REAL BRAIN CT',
    level: 'Posterior Fossa · Basal Ganglia · Lateral Ventricles · Cortex',
    url: 'https://upload.wikimedia.org/wikipedia/commons/5/50/Computed_tomography_of_human_brain_-_large.png',
    credit: 'Mikael Häggström, MD · Wikimedia Commons (CC0 Public Domain)',
    report: '<strong>Emergency Head CT ("Blood Can Be Very Bad"):</strong> Zoom in (<strong>+</strong>) to inspect <b>B</b>lood (bright acute hemorrhage), <b>C</b>isterns, <b>B</b>rain parenchyma/midline shift, <b>V</b>entricles &amp; <b>B</b>one skull fractures — first-line scan in acute stroke &amp; head trauma!',
  },
  mri_brain_sag: {
    label: 'Brain MRI (Sagittal)',
    tag: 'REAL MID-SAGITTAL BRAIN MRI · CORPUS CALLOSUM & BRAINSTEM (CC BY-SA)',
    badge: 'REAL SAGITTAL MRI',
    level: 'Cerebral Cortex · Corpus Callosum · Pituitary · Pons · Cerebellum',
    url: 'https://upload.wikimedia.org/wikipedia/commons/c/c5/MRI_brain_sagittal_section.jpg',
    credit: 'Wikimedia Commons Clinical Archive (CC BY-SA 2.0)',
    report: '<strong>Mid-Sagittal Neuroanatomy Landmarks:</strong> Trace the arched <strong>Corpus Callosum</strong>, <strong>Pituitary Gland</strong> inside the sella turcica, <strong>Midbrain / Pons / Medulla</strong>, <strong>4th Ventricle</strong>, and arbor vitae of the <strong>Cerebellum</strong> — check cerebellar tonsils at foramen magnum (Chiari malformation)!',
  },
  mri_lumbar: {
    label: 'Lumbar Spine T2-MRI',
    tag: 'REAL ANIMATED LUMBAR SPINE T2-WEIGHTED MRI · BRIGHT CSF & DISCS (CC BY 4.0)',
    badge: 'REAL SPINE T2-MRI',
    level: 'L1–S1 Vertebral Bodies · Conus Medullaris · Cauda Equina',
    url: 'https://upload.wikimedia.org/wikipedia/commons/c/ce/Lumbar_MRI_T2-sagittal_animated.gif',
    credit: 'Wikimedia Commons Clinical Archive (CC BY 4.0)',
    report: '<strong>Lumbar Spine T2-MRI (Live Slice Sweep):</strong> Bright white <strong>CSF</strong> fills the thecal sac around the <strong>Conus Medullaris</strong> (terminating at L1/L2) &amp; <strong>Cauda Equina</strong>; hydrated intervertebral discs glow bright — dark/protruding discs compress nerve roots (urgent MRI if Cauda Equina red flags!).',
  },
  mri_knee: {
    label: 'Knee MRI (T1 / Fat-Sat)',
    tag: 'REAL SAGITTAL KNEE MRI · ACL, PCL, MENISCI & PATELLA (CC BY-SA 4.0)',
    badge: 'REAL KNEE MRI',
    level: 'Femur · Tibia · Patella · Cruciate Ligaments · Meniscal Horns',
    url: 'https://upload.wikimedia.org/wikipedia/commons/e/e2/Knee_MRI_T1_TSE_Sagittal.jpg',
    annotatedUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/dc/Knee_MRI_PD_TSE_FS_Sagittal.jpg',
    annotLabel: 'Fat-Sat PD-FS',
    credit: 'Wikimedia Commons Clinical Archive (CC BY-SA 4.0)',
    report: '<strong>Sagittal Knee MRI:</strong> Compare bright fatty bone marrow on <strong>T1</strong> vs. fluid-sensitive <strong>Fat-Sat PD-FS</strong> (click toggle above to suppress marrow fat dark so bone bruising, joint effusion &amp; ACL/meniscal tears glow bright white!).',
  },
};

export const AXIAL_LANDMARKS = [
  { label: 'Brain',            y: 0.83,  tag: 'Cranium' },
  { label: 'T4 Carina',        y: 0.55,  tag: 'T4 · Trachea & Carina' },
  { label: 'T8 IVC/Heart',     y: 0.475, tag: 'T8 · 4-Chamber Heart & IVC Hiatus' },
  { label: 'T10 Esoph.',       y: 0.415, tag: 'T10 · Esophageal Hiatus & Liver Dome' },
  { label: 'T12 Aorta',        y: 0.36,  tag: 'T12 · Aortic Hiatus, Liver & Spleen' },
  { label: 'L1 Transpyloric',  y: 0.30,  tag: 'L1 · Bilateral Kidneys & Pancreas' },
  { label: 'L4 Bifurc.',       y: 0.04,  tag: 'L4–S2 · Iliac Bifurcation, Pelvis & Bladder' },
];

const AXIS_BOUNDS = {
  axial:    { min: -0.85, max: 0.92, step: 0.01, lo: 'Feet',        hi: 'Head' },
  sagittal: { min: -0.30, max: 0.30, step: 0.01, lo: 'Right',       hi: 'Left' },
  coronal:  { min: -0.22, max: 0.22, step: 0.01, lo: 'Back (Post)', hi: 'Front (Ant)' },
};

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
    this.viewModality = 'split'; // 'split' | 'ct' | 'mri' | 'xray'
    this.ctWindow = 'soft';      // 'soft' | 'lung' | 'bone'
    this.mriSeq = 't2';          // 't2' | 't1' | 'stir'
    this.xrayCase = 'full_body';
    this.realCtCase = 'ct_angio_3d';
    this.xrayAnnotated = false;
    this.xrayInvert = false;
    this.xrayWindow = 'std';     // 'std' | 'hi' | 'bone'
    this.spotterActive = false;
    this.spotterTargetId = null;
    this.spotterScore = 0;
    this.spotterTotal = 0;
    this.spotterFeedback = '';
    this.minimized = false;
    this.fullscreen = false;
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;
    this._dragging = false;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._panStartX = 0;
    this._panStartY = 0;
    this.axis = 'axial';
    this.pos = 0.475;

    this._buildDom();
  }

  _buildDom() {
    this.container.innerHTML = `
      <div class="rad-tray-head">
        <div class="rad-head-left">
          <span class="rad-live-dot"></span>
          <strong class="rad-title">CT · MRI · X-Ray PACS</strong>
          <span class="rad-mm-badge" id="radMmBadge">Height 1,385 mm</span>
          <span class="rad-level-text" id="radLevelText">T5–T8 · Mid-Thorax</span>
        </div>
        <div class="rad-head-right">
          <button class="chip-btn active" data-radmode="split" title="Split CT + MRI">Split</button>
          <button class="chip-btn" data-radmode="ct" title="CT Hounsfield Only">CT</button>
          <button class="chip-btn" data-radmode="mri" title="MRI (T2 / T1 / STIR)">MRI</button>
          <button class="chip-btn" data-radmode="real_ct" title="Real Hospital Clinical CT & MRI Archive (CC0 / CC-BY)">Real CT/MRI</button>
          <button class="chip-btn" data-radmode="xray" title="Real Hospital X-Ray Archive + 360° 3D DRR">X-Ray</button>
          <button class="chip-btn active" id="radLabelsBtn" title="Toggle labels">Labels</button>
          <button class="chip-btn" id="radSpotterBtn" title="Radiology OSCE Spotter Quiz">Spotter</button>
          <button class="chip-btn" id="radVrtBtn" title="3D Cinematic CT Angiography (Real 206-Bone + Vascular VRT)">3D VRT</button>
          <button class="chip-btn" id="radSpinBtn" title="Toggle 360° 3D Body Rotation">360°</button>
          <span class="rad-zoom-grp">
            <button class="chip-btn" id="radZoomOutBtn" title="Zoom Out">−</button>
            <button class="chip-btn" id="radZoomResetBtn" title="Reset Zoom & Pan">100%</button>
            <button class="chip-btn" id="radZoomInBtn" title="Zoom In (drag to pan)">+</button>
          </span>
          <button class="chip-btn" id="radFullBtn" title="Expand to Full-Page Lightbox">⤢ Full</button>
          <button class="chip-btn" id="radMinBtn" title="Minimize / Expand">▾</button>
          <button class="chip-btn" id="radCloseBtn" title="Close PACS Panel">✕</button>
        </div>
      </div>

      <div class="rad-body" id="radBody">
        <div class="rad-pacs-toolbar" id="radCtMriToolbar">
          <div class="rad-plane-row">
            <span class="rad-w-lbl">VIEW</span>
            <button class="rad-w-btn active" data-radaxis="axial" title="Top to Bottom (Axial Cross-Section)">Top↓Bot (Axial)</button>
            <button class="rad-w-btn" data-radaxis="sagittal" title="Right to Left (Sagittal Profile)">R↔L (Sagittal)</button>
            <button class="rad-w-btn" data-radaxis="coronal" title="Front to Back (Coronal Plane)">Front↔Back (Coronal)</button>
          </div>
          <div class="rad-window-row">
            <span class="rad-w-lbl">CT</span>
            <button class="rad-w-btn active" data-ctwin="soft" title="Soft Tissue Window (W:400 L:40)">Soft</button>
            <button class="rad-w-btn" data-ctwin="lung" title="Lung Window (W:1500 L:-600)">Lung</button>
            <button class="rad-w-btn" data-ctwin="bone" title="Bone Window (W:2000 L:500)">Bone</button>
            <span class="rad-w-lbl" style="margin-left:5px">MRI</span>
            <button class="rad-w-btn active" data-mriseq="t2" title="T2-Weighted: Water/CSF Bright White">T2</button>
            <button class="rad-w-btn" data-mriseq="t1" title="T1-Weighted: Fat Bright, CSF Dark">T1</button>
            <button class="rad-w-btn" data-mriseq="stir" title="STIR: Fat Suppressed Dark, Fluid/Kidneys/Bladder Bright">STIR</button>
          </div>
          <div class="rad-scrubber-bar" id="radScrubberBar">
            <button class="rad-step-btn" id="radStepDownBtn" title="Step Down">−</button>
            <span class="rad-scrub-end" id="radScrubLo">Feet</span>
            <input type="range" id="radSliceSlider" min="-0.85" max="0.92" step="0.01" value="0.475" />
            <span class="rad-scrub-end" id="radScrubHi">Head</span>
            <button class="rad-step-btn" id="radStepUpBtn" title="Step Up">+</button>
          </div>
          <div class="rad-landmarks-row" id="radLandmarksRow">
            ${AXIAL_LANDMARKS.map((lm) => `<button class="rad-lm-btn" data-lmy="${lm.y}">${lm.label}</button>`).join('')}
          </div>
        </div>

        <div class="rad-pacs-toolbar hidden" id="radXrayToolbar">
          <div class="rad-landmarks-row" id="radXrayCasesRow">
            ${Object.entries(REAL_HOSPITAL_XRAYS)
              .map(([id, item]) => `<button class="rad-lm-btn ${id === 'full_body' ? 'active' : ''}" data-xcase="${id}">${item.label}</button>`)
              .join('')}
          </div>
          <div class="rad-landmarks-row hidden" id="radRealCtCasesRow">
            ${Object.entries(REAL_HOSPITAL_CT_MRI)
              .map(([id, item]) => `<button class="rad-lm-btn ${id === 'ct_angio_3d' ? 'active' : ''}" data-rcase="${id}">${item.label}</button>`)
              .join('')}
          </div>
          <div class="rad-window-row">
            <button class="rad-w-btn hidden" id="radAnnotBtn" title="Toggle Annotated / Alternate Sequence">Annotated Film</button>
            <button class="rad-w-btn" id="radInvertBtn" title="Invert Film (Black/White Flip)">Invert</button>
            <button class="rad-w-btn active" data-xwin="std">Standard</button>
            <button class="rad-w-btn" data-xwin="hi">High Contrast</button>
            <button class="rad-w-btn" data-xwin="bone">Bone Boost</button>
          </div>
        </div>

        <div class="rad-spotter-bar hidden" id="radSpotterBar"></div>

        <div class="rad-canvases" id="radCanvases">
          <div class="rad-panel" id="radCtPanel">
            <div class="rad-panel-tag" id="radCtTag">CT · SOFT TISSUE (W:400 L:40)</div>
            <canvas id="radCtCanvas" width="420" height="315"></canvas>
          </div>
          <div class="rad-panel" id="radMriPanel">
            <div class="rad-panel-tag rad-mri-tag" id="radMriTag">T2-WEIGHTED MRI · WATER = WHITE</div>
            <canvas id="radMriCanvas" width="420" height="315"></canvas>
          </div>
          <div class="rad-panel rad-xray-panel" id="radXrayPanel" style="display:none">
            <div class="rad-panel-tag" id="radXrayTag">REAL FULL-BODY LODOX TRAUMA RADIOGRAPH · HEAD TO TOE</div>
            <div class="rad-film-stage" id="radFilmStage">
              <img id="radXrayImg" class="rad-film-img" alt="Real Hospital Radiograph" draggable="false" />
              <div class="rad-film-loading hidden" id="radFilmLoading">Loading real clinical hospital film...</div>
            </div>
            <div class="rad-film-credit" id="radFilmCredit"></div>
          </div>
        </div>

        <div class="rad-footer" id="radFooter">
          <span class="rad-foot-hint">Real NIH CT/MRI Slices &amp; Real Clinical Radiographs · Click ⤢ Full for full-page lightbox &amp; +/− to zoom!</span>
        </div>
      </div>
    `;

    this.ctCanvas = this.container.querySelector('#radCtCanvas');
    this.mriCanvas = this.container.querySelector('#radMriCanvas');
    this.ctPanel = this.container.querySelector('#radCtPanel');
    this.mriPanel = this.container.querySelector('#radMriPanel');
    this.xrayPanel = this.container.querySelector('#radXrayPanel');
    this.filmStage = this.container.querySelector('#radFilmStage');
    this.xrayImg = this.container.querySelector('#radXrayImg');
    this.filmLoading = this.container.querySelector('#radFilmLoading');
    this.filmCredit = this.container.querySelector('#radFilmCredit');
    this.ctMriToolbar = this.container.querySelector('#radCtMriToolbar');
    this.xrayToolbar = this.container.querySelector('#radXrayToolbar');
    this.xrayCasesRow = this.container.querySelector('#radXrayCasesRow');
    this.realCtCasesRow = this.container.querySelector('#radRealCtCasesRow');
    this.ctTag = this.container.querySelector('#radCtTag');
    this.mriTag = this.container.querySelector('#radMriTag');
    this.xrayTag = this.container.querySelector('#radXrayTag');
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
    this.vrtBtn = this.container.querySelector('#radVrtBtn');
    this.spinBtn = this.container.querySelector('#radSpinBtn');
    this.fullBtn = this.container.querySelector('#radFullBtn');
    this.minBtn = this.container.querySelector('#radMinBtn');
    this.zoomResetBtn = this.container.querySelector('#radZoomResetBtn');
    this.sliceSlider = this.container.querySelector('#radSliceSlider');
    this.scrubLo = this.container.querySelector('#radScrubLo');
    this.scrubHi = this.container.querySelector('#radScrubHi');
    this.annotBtn = this.container.querySelector('#radAnnotBtn');
    this.invertBtn = this.container.querySelector('#radInvertBtn');

    this.xrayImg.addEventListener('load', () => {
      this.filmLoading.classList.add('hidden');
      this.xrayImg.style.opacity = '1';
    });
    this.xrayImg.addEventListener('error', () => {
      this.filmLoading.textContent = 'Real radiograph preview unavailable offline — inspect the 360° 3D Real X-Ray Skeleton behind this panel!';
      this.filmLoading.classList.remove('hidden');
      this.xrayImg.style.opacity = '0';
    });

    this._syncZoomBadge = () => {
      this.zoomResetBtn.textContent = `${Math.round(this.zoom * 100)}%`;
      this.zoomResetBtn.classList.toggle('active', this.zoom > 1.01);
    };

    this._applyFilmTransform = () => {
      const filters = [];
      if (this.xrayInvert) filters.push('invert(1)');
      if (this.xrayWindow === 'hi') filters.push('contrast(1.38) brightness(1.06)');
      else if (this.xrayWindow === 'bone') filters.push('contrast(1.65) brightness(0.94)');
      else filters.push('contrast(1.08)');
      this.xrayImg.style.filter = filters.join(' ');
      this.xrayImg.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
      this.filmStage.style.cursor = this.zoom > 1.01 ? (this._dragging ? 'grabbing' : 'grab') : 'zoom-in';
    };

    this.setZoom = (z) => {
      this.zoom = Math.max(1.0, Math.min(3.0, +z.toFixed(2)));
      if (this.zoom <= 1.01) {
        this.panX = 0;
        this.panY = 0;
      }
      this._syncZoomBadge();
      if (this.viewModality === 'xray' || this.viewModality === 'real_ct') this._applyFilmTransform();
      else this.render(this.axis, this.pos, this.selectedOrganId);
    };

    this.setFullscreen = (on) => {
      this.fullscreen = Boolean(on);
      if (this.fullscreen && this.minimized) {
        this.minimized = false;
        this.radBody.style.display = '';
        this.minBtn.textContent = '▾';
      }
      this.container.classList.toggle('rad-fullscreen', this.fullscreen);
      document.body.classList.toggle('rad-fullscreen-open', this.fullscreen);
      this.fullBtn.textContent = this.fullscreen ? '⤡ Dock' : '⤢ Full';
      this.fullBtn.classList.toggle('active', this.fullscreen);
      this.render(this.axis, this.pos, this.selectedOrganId);
    };

    this.setModality = (mode, notify = false) => {
      this.viewModality = mode;
      this.zoom = 1.0;
      this.panX = 0;
      this.panY = 0;
      this._syncZoomBadge();
      this.container.querySelectorAll('[data-radmode]').forEach((b) => b.classList.toggle('active', b.dataset.radmode === mode));
      const isFilm = mode === 'xray' || mode === 'real_ct';
      this.ctPanel.style.display = isFilm || mode === 'mri' ? 'none' : '';
      this.mriPanel.style.display = isFilm || mode === 'ct' ? 'none' : '';
      this.xrayPanel.style.display = isFilm ? '' : 'none';
      this.ctMriToolbar.classList.toggle('hidden', isFilm);
      this.xrayToolbar.classList.toggle('hidden', !isFilm);
      if (this.xrayCasesRow) this.xrayCasesRow.classList.toggle('hidden', mode !== 'xray');
      if (this.realCtCasesRow) this.realCtCasesRow.classList.toggle('hidden', mode !== 'real_ct');
      this.canvasesWrap.style.gridTemplateColumns = mode === 'split' ? '1fr 1fr' : '1fr';
      if (isFilm && this.spotterActive) {
        this.spotterActive = false;
        this.spotterBtn.classList.remove('active');
        this.spotterBar.classList.add('hidden');
      }
      if (notify && this.callbacks.onModalityChange) {
        this.callbacks.onModalityChange(mode);
      }
      this.render(this.axis, this.pos, this.selectedOrganId);
    };

    this.container.querySelectorAll('[data-radmode]').forEach((btn) => {
      btn.addEventListener('click', () => this.setModality(btn.dataset.radmode, true));
    });

    this.container.querySelectorAll('[data-radaxis]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ax = btn.dataset.radaxis;
        this.axis = ax;
        if (this.callbacks.onChangeAxis) this.callbacks.onChangeAxis(ax);
        else this.render(ax, this.pos, this.selectedOrganId);
      });
    });

    this.sliceSlider.addEventListener('input', () => {
      const val = parseFloat(this.sliceSlider.value);
      this.pos = val;
      if (this.callbacks.onSetSlicePos) this.callbacks.onSetSlicePos(this.axis, val);
      else this.render(this.axis, val, this.selectedOrganId);
    });

    this.container.querySelector('#radStepDownBtn').addEventListener('click', () => {
      const delta = this.axis === 'axial' ? -0.04 : -0.025;
      if (this.callbacks.onStepSlice) this.callbacks.onStepSlice(delta);
    });
    this.container.querySelector('#radStepUpBtn').addEventListener('click', () => {
      const delta = this.axis === 'axial' ? 0.04 : 0.025;
      if (this.callbacks.onStepSlice) this.callbacks.onStepSlice(delta);
    });

    this.container.querySelectorAll('[data-xcase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.xrayCase = btn.dataset.xcase;
        this.xrayAnnotated = false;
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this._syncZoomBadge();
        this.container.querySelectorAll('[data-xcase]').forEach((b) => b.classList.toggle('active', b === btn));
        this.render(this.axis, this.pos, this.selectedOrganId);
      });
    });

    this.container.querySelectorAll('[data-rcase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.realCtCase = btn.dataset.rcase;
        this.xrayAnnotated = false;
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this._syncZoomBadge();
        this.container.querySelectorAll('[data-rcase]').forEach((b) => b.classList.toggle('active', b === btn));
        this.render(this.axis, this.pos, this.selectedOrganId);
      });
    });

    this.annotBtn.addEventListener('click', () => {
      this.xrayAnnotated = !this.xrayAnnotated;
      this.annotBtn.classList.toggle('active', this.xrayAnnotated);
      this._renderRealXrayFilm();
    });

    this.invertBtn.addEventListener('click', () => {
      this.xrayInvert = !this.xrayInvert;
      this.invertBtn.classList.toggle('active', this.xrayInvert);
      this._applyFilmTransform();
    });

    this.container.querySelectorAll('[data-xwin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.xrayWindow = btn.dataset.xwin;
        this.container.querySelectorAll('[data-xwin]').forEach((b) => b.classList.toggle('active', b === btn));
        this._applyFilmTransform();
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
            : this.mriSeq === 'stir'
            ? 'STIR MRI · FAT SUPPRESSED / FLUID BRIGHT'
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
      if (this.viewModality === 'xray') this.setModality('split', true);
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

    this.vrtBtn.addEventListener('click', () => {
      if (this.callbacks.onToggleVrt) {
        const active = this.callbacks.onToggleVrt();
        this.vrtBtn.classList.toggle('active', Boolean(active));
      }
    });

    this.spinBtn.addEventListener('click', () => {
      if (this.callbacks.onToggleSpin) {
        const active = this.callbacks.onToggleSpin();
        this.spinBtn.classList.toggle('active', Boolean(active));
      }
    });

    this.container.querySelector('#radZoomInBtn').addEventListener('click', () => this.setZoom(this.zoom + 0.35));
    this.container.querySelector('#radZoomOutBtn').addEventListener('click', () => this.setZoom(this.zoom - 0.35));
    this.zoomResetBtn.addEventListener('click', () => this.setZoom(1.0));
    this.fullBtn.addEventListener('click', () => this.setFullscreen(!this.fullscreen));

    this.minBtn.addEventListener('click', () => {
      if (this.fullscreen) this.setFullscreen(false);
      this.minimized = !this.minimized;
      this.radBody.style.display = this.minimized ? 'none' : '';
      this.minBtn.textContent = this.minimized ? '▴' : '▾';
    });

    this.container.querySelector('#radCloseBtn').addEventListener('click', () => {
      if (this.fullscreen) this.setFullscreen(false);
      this.setVisible(false);
      if (this.callbacks.onClose) this.callbacks.onClose();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.fullscreen) this.setFullscreen(false);
    });

    this.container.querySelectorAll('.rad-lm-btn[data-lmy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const y = parseFloat(btn.dataset.lmy);
        if (this.callbacks.onJumpAxial) this.callbacks.onJumpAxial(y);
      });
    });

    // Smooth GPU wheel-zoom + click-drag pan on Real Hospital X-Ray Film Stage!
    this.filmStage.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.setZoom(this.zoom + (e.deltaY < 0 ? 0.25 : -0.25));
    }, { passive: false });
    this.filmStage.addEventListener('pointerdown', (e) => {
      if (this.zoom <= 1.01) {
        this.setZoom(1.7);
        return;
      }
      this._dragging = true;
      this._dragStartX = e.clientX;
      this._dragStartY = e.clientY;
      this._panStartX = this.panX;
      this._panStartY = this.panY;
      this.filmStage.setPointerCapture?.(e.pointerId);
      this._applyFilmTransform();
    });
    this.filmStage.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._dragStartX;
      const dy = e.clientY - this._dragStartY;
      const lim = 280 * this.zoom;
      this.panX = Math.max(-lim, Math.min(lim, this._panStartX + dx));
      this.panY = Math.max(-lim, Math.min(lim, this._panStartY + dy));
      this._applyFilmTransform();
    });
    const endFilmDrag = () => {
      if (this._dragging) {
        this._dragging = false;
        this._applyFilmTransform();
      }
    };
    this.filmStage.addEventListener('pointerup', endFilmDrag);
    this.filmStage.addEventListener('pointercancel', endFilmDrag);

    // Slice Canvases (CT & MRI) interaction
    const bindSliceCanvas = (canvas) => {
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.ctrlKey) {
          this.setZoom(this.zoom + (e.deltaY < 0 ? 0.25 : -0.25));
          return;
        }
        const step = e.deltaY < 0 ? (this.axis === 'axial' ? 0.03 : 0.018) : (this.axis === 'axial' ? -0.03 : -0.018);
        if (this.callbacks.onStepSlice) this.callbacks.onStepSlice(step);
      }, { passive: false });

      canvas.addEventListener('pointerdown', (e) => {
        if (this.zoom <= 1.01) return;
        this._dragging = true;
        this._dragStartX = e.clientX;
        this._dragStartY = e.clientY;
        this._panStartX = this.panX;
        this._panStartY = this.panY;
        canvas.setPointerCapture?.(e.pointerId);
        canvas.style.cursor = 'grabbing';
      });

      canvas.addEventListener('pointermove', (e) => {
        if (this._dragging) {
          const rect = canvas.getBoundingClientRect();
          const dx = ((e.clientX - this._dragStartX) / Math.max(rect.width, 1)) * canvas.width;
          const dy = ((e.clientY - this._dragStartY) / Math.max(rect.height, 1)) * canvas.height;
          const maxPanX = (canvas.width * (this.zoom - 1)) * 0.55;
          const maxPanY = (canvas.height * (this.zoom - 1)) * 0.55;
          this.panX = Math.max(-maxPanX, Math.min(maxPanX, this._panStartX + dx));
          this.panY = Math.max(-maxPanY, Math.min(maxPanY, this._panStartY + dy));
          this.render(this.axis, this.pos, this.selectedOrganId);
          return;
        }
        const hit = this._pickOrganAt(canvas, e.clientX, e.clientY);
        if (hit !== this.hoveredOrganId) {
          this.hoveredOrganId = hit;
          canvas.style.cursor = hit ? 'pointer' : (this.zoom > 1.01 ? 'grab' : 'crosshair');
          this.render(this.axis, this.pos, this.selectedOrganId);
        }
        if (!this.spotterActive && this.callbacks.onHoverOrgan) {
          this.callbacks.onHoverOrgan(hit, e.clientX, e.clientY);
        }
      });

      const endDrag = () => {
        if (this._dragging) {
          this._dragging = false;
          canvas.style.cursor = this.zoom > 1.01 ? 'grab' : 'crosshair';
        }
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('pointerleave', () => {
        endDrag();
        if (this.hoveredOrganId) {
          this.hoveredOrganId = null;
          this.render(this.axis, this.pos, this.selectedOrganId);
        }
        if (this.callbacks.onHoverOrgan) this.callbacks.onHoverOrgan(null, 0, 0);
      });

      canvas.addEventListener('click', (e) => {
        if (Math.hypot(e.clientX - this._dragStartX, e.clientY - this._dragStartY) > 6 && this.zoom > 1.01) return;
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

    bindSliceCanvas(this.ctCanvas);
    bindSliceCanvas(this.mriCanvas);
  }

  _renderRealXrayFilm() {
    const isRealCt = this.viewModality === 'real_ct';
    const item = isRealCt
      ? (REAL_HOSPITAL_CT_MRI[this.realCtCase] || REAL_HOSPITAL_CT_MRI.ct_angio_3d)
      : (REAL_HOSPITAL_XRAYS[this.xrayCase] || REAL_HOSPITAL_XRAYS.full_body);
    const hasAnnot = Boolean(item.annotatedUrl);
    this.annotBtn.classList.toggle('hidden', !hasAnnot);
    this.annotBtn.textContent = item.annotLabel || 'Annotated Film';
    this.annotBtn.classList.toggle('active', hasAnnot && this.xrayAnnotated);
    const targetUrl = hasAnnot && this.xrayAnnotated ? item.annotatedUrl : item.url;

    this.xrayTag.textContent = item.tag;
    this.mmBadge.textContent = item.badge;
    this.levelText.textContent = item.level;
    this.filmCredit.textContent = item.credit;
    this.footer.innerHTML = `<span class="rad-foot-hint">${item.report}</span>`;

    if (this.xrayImg.getAttribute('src') !== targetUrl) {
      this.filmLoading.textContent = isRealCt ? 'Loading real hospital CT / MRI scan...' : 'Loading real clinical hospital radiograph...';
      this.filmLoading.classList.remove('hidden');
      this.xrayImg.style.opacity = '0';
      this.xrayImg.src = targetUrl;
      if (this.xrayImg.complete && this.xrayImg.naturalWidth > 0) {
        this.filmLoading.classList.add('hidden');
        this.xrayImg.style.opacity = '1';
      }
    } else if (this.xrayImg.complete && this.xrayImg.naturalWidth > 0) {
      this.filmLoading.classList.add('hidden');
      this.xrayImg.style.opacity = '1';
    }
    this._applyFilmTransform();
  }

  _applyZoomTransform(ctx, W, H) {
    if (this.zoom <= 1.001 && Math.abs(this.panX) < 0.5 && Math.abs(this.panY) < 0.5) return;
    ctx.translate(W * 0.5 + this.panX, H * 0.5 + this.panY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-W * 0.5, -H * 0.5);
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
    if (!visible && this.fullscreen) this.setFullscreen(false);
    this.container.classList.toggle('hidden', !visible);
    if (visible) {
      if (this.minimized) {
        this.minimized = false;
        this.radBody.style.display = '';
        this.minBtn.textContent = '▾';
      }
      this.render(this.axis, this.pos, this.selectedOrganId);
    }
  }

  _pickOrganAt(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    let px = ((clientX - rect.left) / rect.width) * canvas.width;
    let py = ((clientY - rect.top) / rect.height) * canvas.height;
    if (this.zoom > 1.001) {
      px = (px - canvas.width * 0.5 - this.panX) / this.zoom + canvas.width * 0.5;
      py = (py - canvas.height * 0.5 - this.panY) / this.zoom + canvas.height * 0.5;
    }
    let best = null;
    let bestScore = Infinity;
    for (let i = this.hitRegions.length - 1; i >= 0; i--) {
      const h = this.hitRegions[i];
      if (h.organId === 'skin_shell') continue;
      if (px >= h.minPx - 8 && px <= h.maxPx + 8 && py >= h.minPy - 8 && py <= h.maxPy + 8) {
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
    for (let i = 0; i < n; i += step) pts.push({ x: mapX(ptsU[i]), y: mapY(ptsV[i]) });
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
      if (this.mriSeq === 't1') return { fill: prof.t1Fill || prof.mriFill, stroke: prof.t1Stroke || prof.mriStroke };
      if (this.mriSeq === 'stir') return { fill: prof.stirFill || prof.mriFill, stroke: prof.stirStroke || prof.mriStroke };
      return { fill: prof.mriFill, stroke: prof.mriStroke };
    }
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

  _drawAxialBackdrop(ctx, W, H, pos, isMri) {
    const isT1 = isMri && this.mriSeq === 't1';
    const isStir = isMri && this.mriSeq === 'stir';
    const cx = W * 0.5;
    const cy = H * 0.5 + 4;
    const isHead = pos > 0.66;
    const isNeck = pos > 0.54 && pos <= 0.66;
    const isThorax = pos >= 0.38 && pos <= 0.54;
    const rx = isHead ? 74 : isNeck ? 58 : 154;
    const ry = isHead ? 88 : isNeck ? 58 : 102;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = isMri
      ? (isT1 ? 'rgba(228, 238, 250, 0.32)' : isStir ? 'rgba(20, 26, 38, 0.32)' : 'rgba(164, 178, 200, 0.16)')
      : (this.ctWindow === 'bone' ? 'rgba(28, 34, 44, 0.25)' : 'rgba(55, 65, 78, 0.24)');
    ctx.fill();
    ctx.lineWidth = isT1 ? 5.2 : isMri ? 3.6 : 2.4;
    ctx.strokeStyle = isT1 ? 'rgba(244, 249, 255, 0.66)' : isStir ? 'rgba(72, 86, 108, 0.44)' : isMri ? 'rgba(218, 228, 242, 0.34)' : 'rgba(140, 155, 174, 0.26)';
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 10, ry - 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = isMri ? 'rgba(28, 36, 50, 0.48)' : (this.ctWindow === 'bone' ? 'rgba(14, 18, 26, 0.62)' : 'rgba(42, 50, 62, 0.42)');
    ctx.fill();

    if (isThorax) {
      const ribColor = isMri ? (isT1 ? 'rgba(150, 164, 184, 0.42)' : 'rgba(55, 68, 86, 0.55)') : (this.ctWindow === 'bone' ? 'rgba(255, 255, 255, 0.92)' : 'rgba(226, 236, 248, 0.68)');
      ctx.strokeStyle = ribColor;
      ctx.lineWidth = this.ctWindow === 'bone' && !isMri ? 4.2 : 3.0;
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx - 15, ry - 15, 0, side > 0 ? -0.78 : Math.PI - 0.85, side > 0 ? 0.85 : Math.PI + 0.78);
        ctx.stroke();
      });
    }

    if (!isHead) {
      const vy = cy + ry * 0.44;
      const boneFill = isMri ? (isT1 ? 'rgba(182, 194, 212, 0.84)' : isStir ? 'rgba(34, 44, 60, 0.86)' : 'rgba(62, 74, 92, 0.82)') : (this.ctWindow === 'bone' ? 'rgba(252, 254, 255, 0.96)' : 'rgba(232, 240, 250, 0.86)');
      const boneStroke = isMri ? 'rgba(16, 22, 32, 0.95)' : 'rgba(255, 255, 255, 0.98)';
      ctx.beginPath();
      ctx.moveTo(cx - 14, vy + 6); ctx.lineTo(cx - 20, vy + 18); ctx.lineTo(cx, vy + 31); ctx.lineTo(cx + 20, vy + 18); ctx.lineTo(cx + 14, vy + 6); ctx.closePath();
      ctx.fillStyle = boneFill; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = boneStroke; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, vy, 18, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, vy + 16, 7.2, 5.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = isMri ? (isT1 ? 'rgba(14, 20, 30, 0.96)' : 'rgba(240, 248, 255, 0.96)') : 'rgba(26, 34, 46, 0.88)';
      ctx.fill();
    }
    ctx.restore();
  }

  render(axis = this.axis, pos = this.pos, selectedOrganId = this.selectedOrganId) {
    this.axis = axis;
    this.pos = pos;
    this.selectedOrganId = selectedOrganId;
    if (this.container.classList.contains('hidden')) return;

    if (this.viewModality === 'xray' || this.viewModality === 'real_ct') {
      this._renderRealXrayFilm();
      return;
    }

    const b = AXIS_BOUNDS[axis] || AXIS_BOUNDS.axial;
    this.container.querySelectorAll('[data-radaxis]').forEach((btn) => btn.classList.toggle('active', btn.dataset.radaxis === axis));
    this.sliceSlider.min = b.min;
    this.sliceSlider.max = b.max;
    this.sliceSlider.step = b.step;
    this.sliceSlider.value = pos;
    this.scrubLo.textContent = b.lo;
    this.scrubHi.textContent = b.hi;

    const mm = axis === 'axial' ? Math.round((pos + 0.91) * 1000) : Math.round(pos * 1000);
    const levelInfo =
      axis === 'axial'
        ? this.atlasMod.getAxialAnatomicalLevel(pos)
        : axis === 'sagittal'
        ? { level: pos > 0.02 ? 'Left Paramedian Sagittal (R→L)' : pos < -0.02 ? 'Right Paramedian Sagittal (R→L)' : 'Mid-Sagittal Plane (Midline)' }
        : { level: pos > 0.02 ? 'Anterior Coronal Plane (Front↔Back)' : pos < -0.02 ? 'Posterior Coronal Plane (Spine/Kidneys)' : 'Mid-Coronal Whole-Body Plane' };

    this.mmBadge.textContent = axis === 'axial' ? `Height ${mm.toLocaleString()} mm` : `${axis.toUpperCase()} ${mm >= 0 ? '+' : ''}${mm} mm`;
    this.levelText.textContent = levelInfo.level;
    this.landmarksRow.style.display = axis === 'axial' ? 'flex' : 'none';

    let bestBtn = null;
    let bestDist = 0.048;
    this.container.querySelectorAll('.rad-lm-btn[data-lmy]').forEach((btn) => {
      btn.classList.remove('active');
      if (axis !== 'axial') return;
      const dist = Math.abs(parseFloat(btn.dataset.lmy) - pos);
      if (dist < bestDist) { bestDist = dist; bestBtn = btn; }
    });
    if (bestBtn) bestBtn.classList.add('active');

    const slicedOrgans = [];
    this.atlasMod.activeOrganGroups.forEach((group, organId) => {
      if (!group.visible) return;
      const entry = this._getOrganTriangles(organId, group);
      const res = this._intersectOrgan(entry, axis, pos);
      if (!res) return;
      const prof = RADIOLOGY_PROFILES[organId] || {
        ctFill: 'rgba(130,144,162,0.8)', ctStroke: 'rgba(200,214,230,0.85)',
        mriFill: 'rgba(136,152,172,0.8)', mriStroke: 'rgba(210,224,240,0.85)',
        tissue: 'soft', hu: '+45 HU', mri: 'Soft Tissue', zOrder: 4,
      };
      slicedOrgans.push({ organId, prof, ...res });
    });

    slicedOrgans.sort((a, b) => (a.prof.zOrder || 4) - (b.prof.zOrder || 4));

    const W = this.ctCanvas.width;
    const H = this.ctCanvas.height;
    let uCenter = 0, vCenter = 0, scale = 790;
    if (axis === 'axial') {
      uCenter = 0.0; vCenter = -0.01; scale = 790;
    } else if (axis === 'coronal') {
      uCenter = 0.0; vCenter = -0.16; scale = 172;
    } else {
      uCenter = -0.01; vCenter = -0.16; scale = 172;
    }

    const mapX = (u) => W * 0.5 + (u - uCenter) * scale;
    const mapY = (v) => H * 0.5 + (v - vCenter) * scale;
    this.hitRegions = [];

    const drawModality = (ctx, isMri) => {
      ctx.fillStyle = isMri ? '#04070d' : '#050609';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      this._applyZoomTransform(ctx, W, H);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.065)';
      ctx.lineWidth = 1;
      for (let gx = 42; gx < W; gx += 42) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 42; gy < H; gy += 42) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

      // Real Axial cross-section body wall + spine; Coronal & Sagittal render pure real NIH Visible Human CT geometry (no cartoon outlines!)
      if (axis === 'axial') {
        this._drawAxialBackdrop(ctx, W, H, pos, isMri);
      }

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
          if (px < minPx) minPx = px; if (px > maxPx) maxPx = px;
          if (py < minPy) minPy = py; if (py > maxPy) maxPy = py;
          sumX += px; sumY += py;
        }
        const ocx = sumX / ptsU.length;
        const ocy = sumY / ptsU.length;
        if (!isMri) this.hitRegions.push({ organId, cx: ocx, cy: ocy, minPx, maxPx, minPy, maxPy });

        const cols = this._resolveColors(prof, isMri);
        const hull = this._convexHull(ptsU, ptsV, mapX, mapY);
        if (hull.length >= 3) {
          ctx.beginPath();
          ctx.moveTo(hull[0].x, hull[0].y);
          for (let k = 1; k < hull.length; k++) ctx.lineTo(hull[k].x, hull[k].y);
          ctx.closePath();
          ctx.fillStyle = isSel ? 'rgba(14, 165, 233, 0.44)' : isHov ? 'rgba(56, 189, 248, 0.28)' : cols.fill;
          ctx.fill();
        }

        ctx.beginPath();
        for (let i = 0; i < segs.length; i += 4) {
          ctx.moveTo(mapX(segs[i]), mapY(segs[i + 1]));
          ctx.lineTo(mapX(segs[i + 2]), mapY(segs[i + 3]));
        }
        ctx.lineWidth = isSel ? 2.6 : isHov ? 2.1 : 1.4;
        ctx.strokeStyle = isSel ? '#38bdf8' : isHov ? '#7dd3fc' : cols.stroke;
        ctx.stroke();

        if (this.showSliceLabels && organId !== 'skin_shell' && NIH_ORGANS[organId]) {
          const shortName = NIH_ORGANS[organId].name.replace(/\s*\(.*?\)/g, '');
          placedLabels.push({ organId, text: shortName, ax: ocx, ay: ocy, x: ocx, y: ocy, isSel, isHov });
        }
      }

      if (this.showSliceLabels && placedLabels.length) {
        ctx.font = '600 10.5px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const isWhole = axis !== 'axial';
        placedLabels.forEach((lb, idx) => {
          lb.w = ctx.measureText(lb.text).width + 11;
          lb.h = 16;
          if (isWhole) {
            // Pull labels neatly to left & right margins in Coronal / Sagittal so organs stay 100% unobstructed!
            const side = idx % 2 === 0 ? -1 : 1;
            lb.x = side < 0 ? Math.max(lb.w * 0.5 + 22, W * 0.20) : Math.min(W - lb.w * 0.5 - 22, W * 0.80);
            lb.y = Math.max(30, Math.min(H - 22, lb.ay));
          } else {
            lb.x = Math.max(lb.w * 0.5 + 20, Math.min(W - lb.w * 0.5 - 20, lb.ax));
            lb.y = Math.max(30, Math.min(H - 22, lb.ay));
          }
        });
        for (let pass = 0; pass < 7; pass++) {
          for (let i = 0; i < placedLabels.length; i++) {
            for (let j = i + 1; j < placedLabels.length; j++) {
              const a = placedLabels[i], b = placedLabels[j];
              const ox = (a.w + b.w) * 0.5 + 5 - Math.abs(a.x - b.x);
              const oy = (a.h + b.h) * 0.5 + 4 - Math.abs(a.y - b.y);
              if (ox > 0 && oy > 0) {
                const dirY = a.y <= b.y ? -1 : 1;
                a.y = Math.max(28, Math.min(H - 20, a.y + dirY * (oy * 0.58)));
                b.y = Math.max(28, Math.min(H - 20, b.y - dirY * (oy * 0.58)));
                if (!isWhole) {
                  const dirX = a.x <= b.x ? -1 : 1;
                  a.x = Math.max(a.w * 0.5 + 20, Math.min(W - a.w * 0.5 - 20, a.x + dirX * 5));
                  b.x = Math.max(b.w * 0.5 + 20, Math.min(W - b.w * 0.5 - 20, b.x - dirX * 5));
                }
              }
            }
          }
        }
        for (const lb of placedLabels) {
          if (Math.hypot(lb.x - lb.ax, lb.y - lb.ay) > 12) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
            ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(lb.x, lb.y); ctx.lineTo(lb.ax, lb.ay); ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(lb.ax, lb.ay, 2.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = lb.isSel || lb.isHov ? 'rgba(2, 132, 199, 0.94)' : 'rgba(9, 14, 24, 0.88)';
          ctx.fillRect(lb.x - lb.w * 0.5, lb.y - lb.h * 0.5, lb.w, lb.h);
          ctx.strokeStyle = lb.isSel || lb.isHov ? 'rgba(125, 211, 252, 0.92)' : 'rgba(148, 163, 184, 0.28)';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(lb.x - lb.w * 0.5, lb.y - lb.h * 0.5, lb.w, lb.h);
          ctx.fillStyle = lb.isSel || lb.isHov ? '#ffffff' : '#e2e8f0';
          ctx.fillText(lb.text, lb.x, lb.y + 0.5);
        }
      }

      ctx.restore();

      // Orientation Markers fixed cleanly to edges (offset right of top-left modality tag so ZERO overlap!)
      ctx.font = '700 10.5px JetBrains Mono, monospace';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.82)';
      ctx.textBaseline = 'middle';
      if (axis === 'axial') {
        ctx.textAlign = 'right'; ctx.fillText('A', W - 12, 13);
        ctx.textAlign = 'center'; ctx.fillText('P', W * 0.5, H - 11);
        ctx.fillText('R', 12, H * 0.5); ctx.fillText('L', W - 12, H * 0.5);
      } else if (axis === 'coronal') {
        ctx.textAlign = 'right'; ctx.fillText('SUP', W - 10, 13);
        ctx.textAlign = 'center'; ctx.fillText('INF', W * 0.5, H - 11);
        ctx.fillText('R', 12, H * 0.5); ctx.fillText('L', W - 12, H * 0.5);
      } else {
        ctx.textAlign = 'right'; ctx.fillText('SUP', W - 10, 13);
        ctx.textAlign = 'center'; ctx.fillText('INF', W * 0.5, H - 11);
        ctx.fillText('A', 12, H * 0.5); ctx.fillText('P', W - 12, H * 0.5);
      }
    };

    drawModality(this.ctCtx, false);
    drawModality(this.mriCtx, true);

    if (this.spotterActive) {
      const visibleIds = this.hitRegions.map((h) => h.organId);
      if (!this.spotterTargetId || !visibleIds.includes(this.spotterTargetId)) this._pickNewSpotterTarget();
      else this._renderSpotterBar();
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
      if (ddBtn && this.callbacks.onDeepDive) ddBtn.addEventListener('click', () => this.callbacks.onDeepDive(focusId, dd));
    } else {
      const names = slicedOrgans
        .filter((s) => s.organId !== 'skin_shell' && NIH_ORGANS[s.organId])
        .map((s) => NIH_ORGANS[s.organId].name.replace(/\s*\(.*?\)/g, ''));
      this.footer.innerHTML = names.length
        ? `<span class="rad-foot-hint"><strong>Real NIH Visible Human CT Slice (${names.length} organs):</strong> ${names.join(' · ')} — drag slider, scroll wheel, or click <strong>⤢ Full</strong> / <strong>+ Zoom</strong>!</span>`
        : `<span class="rad-foot-hint">Drag slider above to sweep <strong>Top↓Bot (Axial)</strong>, <strong>R↔L (Sagittal)</strong>, or <strong>Front↔Back (Coronal)</strong>!</span>`;
    }
  }
}
