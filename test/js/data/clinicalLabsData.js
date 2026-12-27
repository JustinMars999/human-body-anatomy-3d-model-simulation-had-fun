/**
 * High-Yield Medical School OSCE Clinical Reference Banks
 * Covers Skeleton (Ortho Fractures), Hand (Peripheral Nerves), Skin (Burns & Parkland),
 * Nails (Clinical Signs), Respiratory (ABG Acid-Base), and GI (Abdominal Pain Quadrants).
 */

export const ORTHO_FRACTURES = [
  {
    id: 'colles',
    short: "Colles'",
    title: "Colles' Fracture (Distal Radius)",
    badge: 'FOOSH · DORSAL DISPLACEMENT',
    mechanism: 'Fall onto outstretched hand (FOOSH) in older osteoporotic patients.',
    sign: 'Classic "Dinner-Fork Deformity" — distal radial fragment displaced DORSALLY & radially.',
    risk: 'Acute Median Nerve compression (Carpal Tunnel) & EPL tendon rupture.',
    quiz: {
      q: "An elderly woman falls onto an outstretched hand and presents with a dorsal 'dinner-fork' wrist deformity. Which fracture is most likely?",
      opts: ["Smith's fracture (volar)", "Colles' fracture (dorsal)", "Monteggia fracture"],
      ans: 1,
      exp: "Colles' fracture is an extra-articular distal radius fracture with DORSAL angulation ('dinner-fork'); Smith's is the reverse (volar)."
    }
  },
  {
    id: 'scaphoid',
    short: 'Scaphoid',
    title: 'Scaphoid Waist Fracture',
    badge: 'ANATOMICAL SNUFFBOX · AVN RISK',
    mechanism: 'FOOSH in young adults; initial X-ray is normal in ~15–20% of cases!',
    sign: 'Tenderness in the Anatomical Snuffbox & pain on axial loading of the thumb.',
    risk: 'Retrograde blood supply (from distal → proximal via radial artery) → Proximal Pole Avascular Necrosis (AVN) & non-union!',
    quiz: {
      q: 'Why does a scaphoid waist fracture carry a high risk of proximal pole Avascular Necrosis (AVN)?',
      opts: ['End-artery supply from ulnar nerve', 'Retrograde blood supply enters distally and flows proximally', 'Absence of periosteum on distal pole'],
      ans: 1,
      exp: 'Branches of the radial artery enter the scaphoid distally and travel proximally; a waist fracture cuts off blood flow to the proximal pole!'
    }
  },
  {
    id: 'nof',
    short: 'Hip / NOF',
    title: 'Neck of Femur (NOF) Fracture',
    badge: 'SHORTENED & EXTERNALLY ROTATED',
    mechanism: 'Low-energy fall in elderly; intracapsular fractures disrupt Medial Femoral Circumflex Artery!',
    sign: 'Affected leg is classically SHORTENED and EXTERNALLY ROTATED.',
    risk: 'Intracapsular displaced (Garden III/IV) → high AVN risk → Hemiarthroplasty / Total Hip Replacement; Extracapsular → Dynamic Hip Screw (DHS).',
    quiz: {
      q: 'Which artery supplies most of the femoral head and is disrupted in a displaced intracapsular Neck of Femur fracture?',
      opts: ['Medial Femoral Circumflex Artery', 'Obturator Artery (foveal branch)', 'Popliteal Artery'],
      ans: 0,
      exp: 'Retinacular branches of the Medial Femoral Circumflex Artery supply the femoral head; intracapsular disruption causes AVN.'
    }
  },
  {
    id: 'metabolic',
    short: 'Bone Labs',
    title: 'Osteoporosis vs Osteomalacia vs Paget’s',
    badge: 'CLASSIC BIOCHEMISTRY OSCE',
    mechanism: 'Osteoporosis = Normal Ca²⁺ / PO₄³⁻ / ALP (low bone mass, T-score ≤ -2.5).',
    sign: 'Osteomalacia (Vit D def.) = ↓ Ca²⁺, ↓ PO₄³⁻, ↑↑ ALP, ↑ PTH (Looser pseudofractures).',
    risk: "Paget's Disease = Normal Ca²⁺ / PO₄³⁻, ISOLATED ↑↑↑ ALP (chaotic bone remodeling, skull enlargement, hearing loss).",
    quiz: {
      q: 'A 72-year-old has bone pain, normal serum Calcium & Phosphate, but markedly elevated Alkaline Phosphatase (ALP 680 U/L). Most likely diagnosis?',
      opts: ['Osteoporosis', 'Osteomalacia', "Paget's Disease of Bone"],
      ans: 2,
      exp: "Paget's disease classically presents with normal Ca²⁺/PO₄³⁻ and an isolated sky-high ALP from frantic osteoblastic turnover."
    }
  }
];

export const HAND_NERVES = [
  {
    id: 'median',
    short: 'Median (CTS)',
    title: 'Median Nerve (C6–T1)',
    badge: 'CARPAL TUNNEL · LOAF MUSCLES',
    motor: 'LOAF: Lateral 2 Lumbricals, Opponens pollicis, Abductor pollicis brevis, Flexor pollicis brevis.',
    sensory: 'Palmar thumb, index, middle & radial half of ring finger (palmar cutaneous branch SPARED in Carpal Tunnel!).',
    sign: "Thenar wasting ('Ape Hand'), positive Phalen's & Tinel's signs; proximal lesion causes 'Hand of Benediction' on making a fist.",
    quiz: {
      q: 'Why is sensation over the central palm (thenar eminence) SPARED in Carpal Tunnel Syndrome?',
      opts: ['Supplied by the Ulnar nerve', 'Palmar cutaneous branch travels SUPERFICIAL to the flexor retinaculum', 'Protected by the radial artery'],
      ans: 1,
      exp: 'The palmar cutaneous branch of the Median nerve branches off proximal to the wrist and passes ABOVE the carpal tunnel!'
    }
  },
  {
    id: 'ulnar',
    short: 'Ulnar (Claw)',
    title: 'Ulnar Nerve (C8–T1)',
    badge: 'CUBITAL TUNNEL · GUYON CANAL',
    motor: 'ALL intrinsic hand muscles EXCEPT LOAF (Interossei DAB/PAD, Adductor pollicis, Medial 2 Lumbricals, Hypothenar).',
    sensory: 'Medial 1.5 digits (little finger & ulnar half of ring finger — palmar & dorsal).',
    sign: "Ulnar Claw Hand (ring/little fingers) & positive Froment's Sign (thumb IP flexes via FPL when pulling paper due to weak Adductor Pollicis!).",
    quiz: {
      q: "A patient flexes their thumb IP joint to grip a sheet of paper against resistance (positive Froment's sign). Which nerve is injured?",
      opts: ['Median Nerve', 'Ulnar Nerve', 'Radial Nerve'],
      ans: 1,
      exp: "Adductor Pollicis is innervated by the Ulnar nerve; compensating with Median-innervated Flexor Pollicis Longus causes positive Froment's sign!"
    }
  },
  {
    id: 'radial',
    short: 'Radial (Drop)',
    title: 'Radial Nerve (C5–T1)',
    badge: 'SPIRAL GROOVE · BEST EXTENSORS',
    motor: 'Posterior arm & forearm extensors ("BEST": Brachioradialis, Extensors, Supinator, Triceps).',
    sensory: 'Dorsal 1st webspace (anatomical snuffbox skin — autonomous sensory zone!).',
    sign: 'Classic WRIST DROP & finger-drop after mid-shaft Humerus fracture (spiral groove) or "Saturday Night Palsy" (axilla compression).',
    quiz: {
      q: 'A mid-shaft humeral fracture injures a nerve in the radial (spiral) groove. Which clinical sign results?',
      opts: ['Wrist Drop & numb 1st dorsal webspace', 'Claw Hand & numb little finger', 'Thenar wasting & numb index finger'],
      ans: 0,
      exp: 'Spiral groove injury paralyzes wrist & finger extensors (Wrist Drop) while sparing Triceps (whose branches arise proximally!).'
    }
  }
];

export const SKIN_BURNS = [
  {
    id: 'depth1',
    short: '1st° Superficial',
    title: 'Superficial Epidermal Burn (1st Degree)',
    badge: 'EPIDERMIS ONLY · EXCLUDED FROM TBSA',
    layers: 'Epidermis only (e.g., sunburn). Dry, red, blanches on pressure, painful, NO blisters.',
    healing: 'Heals completely in 3–7 days without scarring. Do NOT include in Parkland %TBSA calculation!',
    parkland: 'Rule of Nines (Adult): Head 9% · Each Arm 9% · Ant. Trunk 18% · Post. Trunk 18% · Each Leg 18% · Perineum 1%.',
  },
  {
    id: 'depth2',
    short: '2nd° Partial',
    title: 'Partial-Thickness Burn (2nd Degree)',
    badge: 'EPIDERMIS + DERMIS · BLISTERS',
    layers: 'Superficial dermal: pink, moist, BLISTERED, VERY PAINFUL, blanches. Deep dermal: blotchy red/white, reduced sensation.',
    healing: 'Superficial heals in 14–21 days; deep dermal may need excision & skin grafting.',
    parkland: 'Parkland Formula (if ≥15% adult / ≥10% child): 4 mL × kg × %TBSA Hartmann’s (give HALF in first 8h from time of burn, HALF over next 16h!).',
  },
  {
    id: 'depth3',
    short: '3rd° Full',
    title: 'Full-Thickness Burn (3rd Degree)',
    badge: 'ALL LAYERS + NERVES DESTROYED · PAINLESS',
    layers: 'Destroys Epidermis, entire Dermis & dermal nerve endings → white/waxy/charred leathery eschar, PAINLESS to pinprick, no blanching.',
    healing: 'Cannot heal spontaneously — requires surgical excision + skin graft (circumferential chest/limb burns need urgent ESCHAROTOMY!).',
    parkland: 'Airway Red Flags: Singed nasal hairs, facial soot, hoarse voice, stridor → EARLY INTUBATION before airway swells shut!',
  }
];

export const NAIL_SIGNS = [
  {
    id: 'clubbing',
    short: 'Clubbing',
    title: 'Digital Clubbing (Schamroth’s Window Lost)',
    badge: 'LOVIBOND ANGLE > 180°',
    sign: 'Loss of diamond-shaped Schamroth’s window when opposing fingernails touch; boggy nail bed fluctuation & drumstick fingertips.',
    causes: 'Lung Cancer, IPF, Bronchiectasis, Cystic Fibrosis, Infective Endocarditis, Cyanotic Heart Disease, IBD, Cirrhosis.',
  },
  {
    id: 'koilonychia',
    short: 'Koilonychia',
    title: 'Koilonychia ("Spoon-Shaped Nails")',
    badge: 'IRON DEFICIENCY ANEMIA',
    sign: 'Thin, concave, spoon-shaped nail plate capable of holding a drop of water.',
    causes: 'Chronic Iron Deficiency Anemia (check FBC, Ferritin, Plummer–Vinson triad: dysphagia + glossitis + IDA).',
  },
  {
    id: 'splinter',
    short: 'Splinter Hem.',
    title: 'Splinter Hemorrhages',
    badge: 'INFECTIVE ENDOCARDITIS (DUKE)',
    sign: 'Tiny longitudinal dark-red/brown lines beneath the nail plate running along capillary ridges.',
    causes: 'Trauma (most common overall), Infective Endocarditis (vascular phenomenon — check fever + new murmur!), Vasculitis.',
  },
  {
    id: 'beaus',
    short: "Beau's Lines",
    title: "Beau's Lines & Muehrcke's / Leukonychia",
    badge: 'SYSTEMIC ILLNESS TIMELINE',
    sign: "Beau's lines = transverse grooves from temporary Nail Matrix arrest (nails grow ~3 mm/month → measures exact date of severe illness!).",
    causes: 'Severe sepsis, chemotherapy, zinc deficiency; Terry’s nails / white Leukonychia → Hypoalbuminemia (Cirrhosis / Nephrotic syndrome).',
  }
];

export const ABG_CASES = [
  {
    id: 'normal',
    short: 'Normal',
    title: 'Normal Arterial Blood Gas (ABG)',
    ph: '7.40', paco2: '5.3 kPa', hco3: '24 mmol/L', pao2: '13.2 kPa',
    dx: 'Normal Acid–Base Balance (pH 7.35–7.45 · PaCO₂ 4.7–6.0 · HCO₃⁻ 22–26)',
    note: 'Remember: CO₂ is ACID (controlled by Lungs); HCO₃⁻ is BASE (controlled by Kidneys).',
  },
  {
    id: 'copd',
    short: 'COPD (Resp Acid)',
    title: 'Decompensated COPD (Type 2 Resp. Failure)',
    ph: '7.26 ↓', paco2: '8.4 kPa ↑↑', hco3: '29 mmol/L ↑', pao2: '7.6 kPa ↓',
    dx: 'Acute-on-Chronic Respiratory Acidosis (Partial Renal Compensation)',
    note: 'NHS / KKM Management: Controlled O₂ (Venturi target SpO₂ 88–92%), nebulized bronchodilators, steroids & BiPAP NIV if pH < 7.35 & PaCO₂ > 6.0 kPa!',
  },
  {
    id: 'dka',
    short: 'DKA (Metab Acid)',
    title: 'Diabetic Ketoacidosis (High Anion Gap)',
    ph: '7.18 ↓', paco2: '2.9 kPa ↓', hco3: '10 mmol/L ↓↓', pao2: '13.8 kPa',
    dx: 'High Anion Gap Metabolic Acidosis (Kussmaul Respiratory Compensation!)',
    note: 'Mnemonic "MUDPILES". NHS JBDS-IP / KKM DKA (Glu >11, Ketones >3, pH <7.3): IV 0.9% NaCl + Fixed-Rate IV Insulin (0.1 U/kg/h) + K⁺ replacement!',
  },
  {
    id: 'hypervent',
    short: 'PE / Anxiety',
    title: 'Acute Pulmonary Embolism / Hyperventilation',
    ph: '7.51 ↑', paco2: '3.4 kPa ↓', hco3: '23 mmol/L', pao2: '8.9 kPa ↓',
    dx: 'Acute Respiratory Alkalosis with Hypoxemia (Type 1 Resp. Failure)',
    note: 'Blowing off CO₂ raises pH (>7.45); low PaO₂ + tachycardia + pleuritic chest pain = calculate Wells Score & urgent CTPA!',
  },
  {
    id: 'vomit',
    short: 'Vomiting',
    title: 'Severe Persistent Vomiting / Pyloric Stenosis',
    ph: '7.52 ↑', paco2: '6.2 kPa ↑', hco3: '36 mmol/L ↑↑', pao2: '12.4 kPa',
    dx: 'Hypochloremic, Hypokalemic Metabolic Alkalosis',
    note: 'Losing gastric HCl depletes H⁺ & Cl⁻ while raising HCO₃⁻; treat with IV 0.9% NaCl + KCl!',
  }
];

export const GI_QUADRANTS = [
  {
    id: 'ruq',
    short: 'RUQ (Liver/GB)',
    title: 'Right Upper Quadrant (RUQ)',
    badge: "MURPHY'S SIGN · CHARCOT'S TRIAD",
    organs: 'Liver, Gallbladder, Biliary tree, Duodenum, Hepatic flexure, Right Kidney.',
    dx: 'Biliary Colic, Acute Cholecystitis (positive Murphy’s sign = inspiratory arrest on palpation!), Ascending Cholangitis (Charcot’s Triad: Fever + Jaundice + RUQ Pain!).',
  },
  {
    id: 'rlq',
    short: 'RLQ (Appendix)',
    title: 'Right Lower Quadrant (RLQ / RIF)',
    badge: "McBURNEY'S POINT · ROVSING'S SIGN",
    organs: 'Appendix, Cecum, Terminal Ileum, Right Ovary/Fallopian Tube, Right Ureter.',
    dx: 'Acute Appendicitis (central periumbilical pain migrating to McBurney’s point 1/3 from ASIS to umbilicus!), Ectopic Pregnancy (ALWAYS do β-hCG!), Crohn’s ileitis.',
  },
  {
    id: 'epigastric',
    short: 'Epigastric',
    title: 'Epigastric Region',
    badge: 'PANCREATITIS · PEPTIC ULCER · ACS',
    organs: 'Stomach, Duodenum, Pancreas, Abdominal Aorta, Inferior Heart surface.',
    dx: 'Acute Pancreatitis (radiates to BACK — check Serum Lipase/Amylase!), Perforated Peptic Ulcer (rigid board-like abdomen + free air under diaphragm on CXR!), Inferior MI.',
  },
  {
    id: 'llq',
    short: 'LLQ (Sigmoid)',
    title: 'Left Lower Quadrant (LLQ / LIF)',
    badge: 'DIVERTICULITIS · VOLVULUS',
    organs: 'Descending & Sigmoid Colon, Left Ovary/Tube, Left Ureter.',
    dx: 'Acute Diverticulitis ("left-sided appendicitis" — fever + LLQ tenderness + raised CRP), Sigmoid Volvulus ("coffee-bean sign" on AXR!), Ovarian Torsion.',
  }
];

export const DERMATOME_REFLEXES = [
  {
    id: 'c56',
    short: 'C5–C6',
    title: 'C5–C6 · Biceps & Brachioradialis Reflex',
    badge: 'THUMB DERMATOME (C6)',
    dermatome: 'C5 = Lateral deltoid ("regimental badge") · C6 = Lateral forearm & THUMB ("make a 6 with thumb & index!").',
    myotome: 'C5 = Shoulder abduction (Deltoid) & Elbow flexion · C6 = Wrist extension.',
    reflex: 'Biceps Reflex (C5–C6) & Brachioradialis (C5–C6) · Erb–Duchenne Palsy = "Waiter’s Tip"!',
  },
  {
    id: 'c7',
    short: 'C7',
    title: 'C7 · Triceps Reflex',
    badge: 'MIDDLE FINGER DERMATOME',
    dermatome: 'C7 = Middle Finger (classic cervical disc herniation at C6/C7!).',
    myotome: 'Elbow extension (Triceps) & Wrist flexion.',
    reflex: 'Triceps Reflex (C7 — "7-Up, kick the Triceps!").',
  },
  {
    id: 't4t10',
    short: 'T4 / T10',
    title: 'T4 & T10 · Thoracic Trunk Landmarks',
    badge: 'SPINAL CORD LEVEL EXAM',
    dermatome: 'T4 = Nipple line ("T4 at the Teat-pore") · T10 = Umbilicus ("T10 at the Bellybut-TEN") · L1 = Inguinal ligament.',
    myotome: 'Intercostal & abdominal wall muscles (T7–T12).',
    reflex: 'Essential for localizing spinal cord compression / sensory level in Cauda Equina or Transverse Myelitis!',
  },
  {
    id: 'l34',
    short: 'L3–L4',
    title: 'L3–L4 · Patellar (Knee-Jerk) Reflex',
    badge: 'MEDIAL MALLEOLUS (L4)',
    dermatome: 'L3 = Medial Knee · L4 = Medial lower leg & MEDIAL MALLEOLUS.',
    myotome: 'L3–L4 = Knee extension (Quadriceps) & Ankle dorsiflexion (L4 Tibialis Anterior).',
    reflex: 'Patellar Tendon Reflex (L3–L4 · "Kick the Door, L3–L4!") via Femoral Nerve.',
  },
  {
    id: 'l5s1',
    short: 'L5 / S1',
    title: 'L5 & S1–S2 · Ankle-Jerk Reflex & Sciatica',
    badge: 'BIG TOE (L5) · LATERAL FOOT (S1)',
    dermatome: 'L5 = Dorsum of foot & GREAT TOE · S1 = Lateral foot & SOLE (little toe).',
    myotome: 'L5 = Great toe dorsiflexion (EHL — Foot Drop!) · S1 = Ankle plantarflexion (Gastrocnemius).',
    reflex: 'Achilles / Ankle-Jerk Reflex (S1–S2 · "Buckle My Shoe, S1–S2!") via Tibial Nerve.',
  }
];

