// Real Clinical Cardiac POCUS / Echocardiography Trainer Data
// Inspired by bedside ER echo training & the standardized 17-Segment AHA Bull's-Eye model.
// Every clinical scan URL below is a verified open-license (CC0 / CC-BY / CC-BY-SA) Wikimedia Commons echocardiogram.

export const POCUS_VIEWS = {
  plax: {
    id: 'plax',
    short: 'PLAX',
    name: 'Parasternal Long Axis (PLAX)',
    badge: 'LEFT STERNAL BORDER · 3RD–4TH ICS · MARKER → RIGHT SHOULDER (10 O’CLOCK)',
    imgUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/16/LeftParasternalLongAxis.gif',
    altImgUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/b3/PLAX_Mmode.jpg',
    altLabel: 'M-Mode LV Trace',
    credit: 'Wikimedia Commons · Real Clinical PLAX Loop + Cutaway Ref (CC BY 2.5)',
    probeSite: '3rd–4th Left Intercostal Space, just left of sternum',
    marker: 'Pointing toward Right Shoulder (10–11 o’clock)',
    structures: 'RVOT (top) · Interventricular Septum · LV Cavity · Mitral & Aortic Valves · Left Atrium · Descending Aorta',
    pearl: '<strong>ER Bedside Gold (BSE / NHAM):</strong> Distinguish <strong>Pericardial Effusion</strong> (tracks <em>anterior</em> to Descending Aorta) from <strong>Pleural Effusion</strong> (tracks <em>posterior</em> to Descending Aorta)! Also eyeball EPSS (Mitral E-point septal separation &lt;7 mm = normal EF).',
    // Anterior parasternal probe slicing obliquely from patient's Right Shoulder base → Left Apex (+x, -y)
    planePos: [-0.08, 0.04, 0.30],
    planeRot: [0.16, 0.22, -0.52],
    camPos: [-0.35, 0.32, 4.15],
    camTarget: [0.02, 0.0, 0.0],
  },
  psax: {
    id: 'psax',
    short: 'PSAX',
    name: 'Parasternal Short Axis (PSAX · Mid-Papillary)',
    badge: 'LEFT STERNAL BORDER · 3RD–4TH ICS · MARKER → LEFT SHOULDER (2 O’CLOCK)',
    imgUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/46/LeftVentricleShortAxis.gif',
    altImgUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4b/PSAX_Aortenklappe.png',
    altLabel: 'Aortic Valve (Mercedes Sign)',
    credit: 'Wikimedia Commons · Real Clinical PSAX LV Loop + Cutaway Ref (CC BY 2.5)',
    probeSite: 'Rotate probe 90° clockwise from PLAX (same 3rd–4th L ICS)',
    marker: 'Pointing toward Left Shoulder (1–2 o’clock)',
    structures: 'Circular LV "Donut" · Anterolateral & Posteromedial Papillary Muscles · Crescentic RV · All 3 Coronary Territories!',
    pearl: '<strong>Best Single View for Regional Wall Motion & RV Strain:</strong> All 3 coronary territories (<strong>LAD</strong> anterior/septum, <strong>RCA</strong> inferior, <strong>LCx</strong> lateral) are seen simultaneously! Flattened septum creating a <strong>"D-Shaped LV"</strong> = acute RV pressure overload (Massive PE!).',
    // Parasternal probe rotated 90° clockwise slicing transversely across mid-LV "donut"
    planePos: [0.02, -0.10, 0.30],
    planeRot: [1.18, 0.22, 0.42],
    camPos: [1.95, 1.55, 3.45],
    camTarget: [0.02, -0.06, 0.0],
  },
  a4c: {
    id: 'a4c',
    short: 'A4C',
    name: 'Apical 4-Chamber (A4C)',
    badge: 'APEX / 5TH ICS MID-CLAVICULAR · MARKER → LEFT FLANK (3 O’CLOCK)',
    imgUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/59/Ultrasound_of_human_heart_apical_4-cahmber_view.gif',
    altImgUrl: 'https://upload.wikimedia.org/wikipedia/commons/b/bf/Echocardiogram_4chambers.jpg',
    altLabel: 'High-Res Still Frame',
    credit: 'Wikimedia Commons · Real Clinical A4C Loop (CC BY-SA 3.0)',
    probeSite: 'Point of Maximal Impulse (5th L ICS, mid-clavicular line)',
    marker: 'Pointing toward Patient’s Left / Bed (2–3 o’clock)',
    structures: 'LV & RV (apex at top of screen) · LA & RA (bottom) · Interventricular Septum · Mitral & Tricuspid Valves',
    pearl: '<strong>RV:LV Size Ratio & McConnell’s Sign:</strong> Normally RV &lt; 0.6× LV width. Dilated RV (&gt;1:1) with akinetic mid-free wall + hyperkinetic apex (<strong>McConnell’s Sign</strong>) strongly points to acute <strong>Pulmonary Embolism</strong>! Tilt slightly anterior for <strong>A5C</strong> (LVOT + Aortic Valve).',
    // True APICAL probe placement: bottom-right cardiac apex (+x, -y) fanning UPWARD through all 4 chambers!
    planePos: [0.34, -0.18, 0.16],
    planeRot: [0.04, 0.04, 2.74],
    camPos: [-0.25, -0.22, 4.35],
    camTarget: [0.04, -0.04, 0.0],
  },
  a2c: {
    id: 'a2c',
    short: 'A2C',
    name: 'Apical 2-Chamber (A2C · Biplane EF)',
    badge: 'APEX · ROTATE 60° COUNTER-CLOCKWISE FROM A4C · MARKER → 12–1 O’CLOCK',
    imgUrl: 'https://upload.wikimedia.org/wikipedia/commons/c/c1/A2Cnormal1.gif',
    altImgUrl: 'https://upload.wikimedia.org/wikipedia/commons/6/61/Apikal4D.gif',
    altLabel: '4D Apical Mitral Loop',
    credit: 'Wikimedia Commons / CardioNetworks ECHOpedia · Real Clinical A2C Loop (CC BY-SA 3.0)',
    probeSite: 'Apex (5th L ICS) — rotate ~60° counter-clockwise from A4C',
    marker: 'Pointing Superiorly toward Left Neck (12–1 o’clock)',
    structures: 'Left Ventricle (Anterior Wall on right · Inferior Wall on left) · Left Atrium · Mitral Valve (No RV visible!)',
    pearl: '<strong>Biplane Simpson’s LVEF & Inferior/Anterior Wall Check:</strong> Paired with A4C to compute clinical <strong>LVEF %</strong> and directly compare the <strong>Anterior Wall (LAD)</strong> against the <strong>Inferior Wall (RCA)</strong>!',
    // True APICAL probe placement rotated ~60° CCW slicing LV Anterior + Inferior walls (no RV!)
    planePos: [0.38, -0.18, 0.14],
    planeRot: [0.06, 1.02, 2.74],
    camPos: [2.05, -0.20, 3.65],
    camTarget: [0.12, -0.04, 0.0],
  },
  subcostal: {
    id: 'subcostal',
    short: 'Subcostal',
    name: 'Subcostal 4-Chamber & IVC',
    badge: 'SUBXIPHOID · FLAT PROBE AIMED AT LEFT SHOULDER · MARKER → 3 O’CLOCK',
    imgUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/91/Subcostal_view_of_heart.gif',
    altImgUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/52/Ultrasound_image_IVC_110322102327_1027040.jpg',
    altLabel: 'Subcostal IVC Scan',
    credit: 'Wikimedia Commons · Real Clinical Subcostal Loop + Cutaway Ref (CC BY 2.5)',
    probeSite: 'Just below Xiphoid Process, using Liver as acoustic window',
    marker: 'Pointing to Patient’s Left (3 o’clock) · Rotate to 12 o’clock for IVC',
    structures: 'Liver (top near-field) · Pericardium · Right Ventricle (closest to liver!) · RA · LV · LA · IVC',
    pearl: '<strong>FAST Exam, Tamponade & IVC (ASE / BSE Standard):</strong> Look for dark pericardial fluid with <strong>diastolic RV collapse</strong> (Tamponade). Rotate to 12 o’clock for <strong>IVC</strong>: <strong>&lt;2.1 cm &amp; &gt;50% sniff collapse</strong> = normal RA pressure (0–5 mmHg); &gt;2.1 cm &amp; &lt;50% = elevated (10–20 mmHg)!',
    // True SUBXIPHOID probe placement: BELOW the heart fanning UPWARD through liver/diaphragm into RV → LV!
    planePos: [-0.04, -0.32, 0.28],
    planeRot: [0.55, 0.0, Math.PI],
    camPos: [0.15, -1.05, 4.15],
    camTarget: [0.02, -0.08, 0.0],
  },
};

export const POCUS_VIEW_LIST = ['plax', 'psax', 'a4c', 'a2c', 'subcostal'];

// Standardized AHA 17-Segment Left Ventricular Bull's-Eye Model
// Angles in degrees (0° = Top / Anterior 12 o'clock, clockwise: Lateral=Right, Inferior=Bottom, Septal=Left)
export const AHA_17_SEGMENTS = [
  // Basal ring (1–6): 6 segments of 60° each, centered at 0°, 300°, 240°, 180°, 120°, 60°
  { id: 1, ring: 'basal', name: 'Basal Anterior', artery: 'LAD', a0: -30, a1: 30 },
  { id: 2, ring: 'basal', name: 'Basal Anteroseptal', artery: 'LAD', a0: -90, a1: -30 },
  { id: 3, ring: 'basal', name: 'Basal Inferoseptal', artery: 'RCA', a0: -150, a1: -90 },
  { id: 4, ring: 'basal', name: 'Basal Inferior', artery: 'RCA', a0: 150, a1: 210 },
  { id: 5, ring: 'basal', name: 'Basal Inferolateral', artery: 'LCx', a0: 90, a1: 150 },
  { id: 6, ring: 'basal', name: 'Basal Anterolateral', artery: 'LCx', a0: 30, a1: 90 },
  // Mid-cavity ring (7–12)
  { id: 7, ring: 'mid', name: 'Mid Anterior', artery: 'LAD', a0: -30, a1: 30 },
  { id: 8, ring: 'mid', name: 'Mid Anteroseptal', artery: 'LAD', a0: -90, a1: -30 },
  { id: 9, ring: 'mid', name: 'Mid Inferoseptal', artery: 'RCA', a0: -150, a1: -90 },
  { id: 10, ring: 'mid', name: 'Mid Inferior', artery: 'RCA', a0: 150, a1: 210 },
  { id: 11, ring: 'mid', name: 'Mid Inferolateral', artery: 'LCx', a0: 90, a1: 150 },
  { id: 12, ring: 'mid', name: 'Mid Anterolateral', artery: 'LCx', a0: 30, a1: 90 },
  // Apical ring (13–16): 4 segments of 90° each (Anterior, Septal, Inferior, Lateral)
  { id: 13, ring: 'apical', name: 'Apical Anterior', artery: 'LAD', a0: -45, a1: 45 },
  { id: 14, ring: 'apical', name: 'Apical Septal', artery: 'LAD', a0: -135, a1: -45 },
  { id: 15, ring: 'apical', name: 'Apical Inferior', artery: 'RCA', a0: 135, a1: 225 },
  { id: 16, ring: 'apical', name: 'Apical Lateral', artery: 'LCx', a0: 45, a1: 135 },
  // Apex cap (17)
  { id: 17, ring: 'apex', name: 'LV Apex (True Cap)', artery: 'LAD', a0: 0, a1: 360 },
];

// Wall Motion Score per segment: 1 = Normokinetic (normal), 2 = Hypokinetic (reduced), 3 = Akinetic (no thickening)
export const CORONARY_PRESETS = {
  normal: {
    id: 'normal',
    short: 'Normal',
    title: 'Normal LV Systolic Function',
    lvef: 62,
    wmsi: '1.00',
    ecgLeads: 'Normal Sinus · Isoelectric ST Segments',
    color: '#10b981',
    scores: {}, // default all 1
    ischemiaPos: null,
    contractility: 1.0,
    summary: 'All 17 AHA myocardial segments thicken symmetrically (&gt;40% inward excursion). Normal <strong>LVEF 55–70%</strong> and <strong>WMSI 1.00</strong>.',
  },
  lad: {
    id: 'lad',
    short: 'LAD MI',
    title: 'Proximal LAD Occlusion (Anterior / Apical STEMI)',
    lvef: 36,
    wmsi: '1.82',
    ecgLeads: 'ST Elevation in V1–V4 (+ I, aVL if proximal)',
    color: '#ef4444',
    // Segments 1, 2, 7, 8, 13, 14, 17 affected!
    scores: { 1: 3, 2: 3, 7: 3, 8: 3, 13: 3, 14: 3, 17: 3 },
    ischemiaPos: [0.30, -0.48, 0.34], // Anterior LV wall & apex
    contractility: 0.42,
    summary: '<strong>"Widowmaker" Occlusion:</strong> Akinesis of Anterior wall, Anteroseptum, and Apex (7 segments: 1, 2, 7, 8, 13, 14, 17). Watch for <strong>LV Apical Thrombus</strong> &amp; cardiogenic shock!',
  },
  rca: {
    id: 'rca',
    short: 'RCA MI',
    title: 'RCA Occlusion (Inferior STEMI ± RV Infarct)',
    lvef: 48,
    wmsi: '1.47',
    ecgLeads: 'ST Elevation in II, III, aVF (III > II!)',
    color: '#f97316',
    // Segments 3, 4, 9, 10, 15 affected!
    scores: { 3: 2, 4: 3, 9: 2, 10: 3, 15: 3 },
    ischemiaPos: [-0.08, -0.52, -0.24], // Inferior diaphragmatic wall
    contractility: 0.65,
    summary: '<strong>Inferior Wall &amp; AV Node Risk:</strong> Akinetic/hypokinetic Inferior &amp; Inferoseptal wall (segments 3, 4, 9, 10, 15). Avoid <strong>Nitrates</strong> if RV infarction is present (preload-dependent!).',
  },
  lcx: {
    id: 'lcx',
    short: 'LCx MI',
    title: 'LCx Occlusion (Lateral / Inferolateral STEMI)',
    lvef: 51,
    wmsi: '1.41',
    ecgLeads: 'ST Elevation in I, aVL, V5–V6 (or V1–V3 depression = Posterior)',
    color: '#eab308',
    // Segments 5, 6, 11, 12, 16 affected!
    scores: { 5: 3, 6: 2, 11: 3, 12: 2, 16: 2 },
    ischemiaPos: [0.58, -0.18, -0.05], // Lateral LV wall
    contractility: 0.72,
    summary: '<strong>Lateral Wall &amp; Papillary Muscle Risk:</strong> Lateral &amp; Inferolateral wall hypokinesis/akinesis (segments 5, 6, 11, 12, 16). Monitor for acute <strong>Mitral Regurgitation</strong>!',
  },
};

export const POCUS_QUIZ_BANK = [
  {
    id: 'pq1',
    q: 'In the PLAX view, fluid tracking ANTERIOR to the Descending Thoracic Aorta represents:',
    opts: ['Pleural Effusion', 'Pericardial Effusion', 'Ascites', 'Gastric Fluid'],
    ans: 1,
    exp: 'Pericardial effusions track ANTERIOR to the descending aorta (between heart and aorta); pleural effusions extend POSTERIOR to the descending aorta.',
  },
  {
    id: 'pq2',
    q: 'A patient with chest pain shows akinesis of AHA segments 1, 2, 7, 8, 13, 14, and 17 (Anterior + Apex) with LVEF 36%. Culprit artery?',
    opts: ['Right Coronary Artery (RCA)', 'Left Circumflex Artery (LCx)', 'Left Anterior Descending (LAD)', 'Posterior Descending Artery (PDA)'],
    ans: 2,
    exp: 'The LAD supplies the anterior wall, anterior septum, and LV apex (segments 1, 2, 7, 8, 13, 14, 17) — corresponding to ECG leads V1–V4.',
  },
  {
    id: 'pq3',
    q: 'Which single bedside POCUS view displays all 3 coronary territories simultaneously and shows a "D-Shaped LV" in massive Pulmonary Embolism?',
    opts: ['Subcostal IVC', 'Parasternal Short Axis (PSAX) Mid-Papillary', 'Apical 2-Chamber (A2C)', 'Suprasternal Notch'],
    ans: 1,
    exp: 'PSAX at the mid-papillary level cuts across Anterior/Septal (LAD), Inferior (RCA), and Lateral (LCx) walls at once — and RV pressure overload flattens the septum into a "D".',
  },
  {
    id: 'pq4',
    q: 'On Subcostal POCUS in a hypotensive trauma patient, you see circumferential dark fluid with DIASTOLIC collapse of the Right Ventricle. Diagnosis?',
    opts: ['Constrictive Pericarditis', 'Cardiac Tamponade', 'Dilated Cardiomyopathy', 'Aortic Stenosis'],
    ans: 1,
    exp: 'Diastolic RV collapse (and systolic RA collapse) inside a pericardial effusion is the hallmark bedside echo sign of Cardiac Tamponade requiring urgent pericardiocentesis!',
  },
  {
    id: 'pq5',
    q: 'An Inferior STEMI (ST elevation in II, III, aVF) shows akinesis in AHA segments 4, 10, and 15. Which coronary artery is most commonly occluded?',
    opts: ['Right Coronary Artery (RCA)', 'Left Anterior Descending (LAD)', 'Left Main Coronary Artery', 'First Diagonal Branch (D1)'],
    ans: 0,
    exp: 'In ~85% of patients (right-dominant circulation), the RCA supplies the inferior wall (segments 3, 4, 9, 10, 15) and the AV node!',
  },
];
