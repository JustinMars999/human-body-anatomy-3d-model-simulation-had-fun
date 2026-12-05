/**
 * Bilingual EN / Bahasa Melayu (Asasi Perubatan UPNM) Clinical Terms & Search Index
 * 100% Free & Open-Source Educational Dictionary
 */

export const BM_SYSTEMS = {
  cardiovascular: 'Kardiovaskular (Jantung & Salur Darah)',
  respiratory: 'Respiratori (Paru-paru & Salur Udara)',
  digestive: 'Pencernaan (Hati, Pankreas & Usus)',
  urinary: 'Urinari (Buah Pinggang & Pundi Kencing)',
  reproductive: 'Pembiakan (Reproduktif)',
  nervous: 'Saraf & Deria (Otak & Saraf Tunjang)',
  skeletal: 'Rangka & Sendi (Tulang)',
  lymphatic: 'Limfatik & Imun (Limpa & Timus)',
  integumentary: 'Kulit (Lapisan Luar Badan)',
};

export const BM_ORGANS = {
  heart: 'Jantung',
  trachea: 'Trakea (Salur Pernafasan)',
  larynx: 'Larinks (Peti Suara)',
  liver: 'Hati',
  pancreas: 'Pankreas',
  large_intestine: 'Usus Besar (Kolon)',
  small_intestine: 'Usus Kecil',
  kidney_left: 'Buah Pinggang Kiri',
  kidney_right: 'Buah Pinggang Kanan',
  bladder: 'Pundi Kencing',
  spleen: 'Limpa',
  thymus: 'Kelenjar Timus',
  spinal_cord: 'Saraf Tunjang',
  pelvis: 'Tulang Pelvis (Pinggul)',
  sternum: 'Sternum (Tulang Dada)',
  knee_left: 'Kaki & Lutut Kiri',
  knee_right: 'Kaki & Lutut Kanan',
  prostate: 'Kelenjar Prostat',
  uterus: 'Rahim (Uterus) & Serviks',
  ovary_left: 'Ovari & Tiub Fallopio Kiri',
  ovary_right: 'Ovari & Tiub Fallopio Kanan',
  lung: 'Paru-paru',
  brain: 'Otak',
  blood_vasculature: 'Rangkaian Salur Darah Penuh',
  skin_shell: 'Lapisan Kulit Badan',
};

export const UI_LABELS = {
  en: {
    atlas: '🧍 3D Atlas',
    skeleton: '🦴 Skeleton',
    surgical: '🔪 Circumcision',
    skin_hand: '🔬 Organs & ENT',
    blood: '❤️ Blood',
    physio: '💪 Muscle/Chem',
    quiz: '🎯 Study Path',
    searchPlaceholder: 'Search any organ, bone, ENT, or lab... (/)',
    view3d: '🧍 3D View',
    viewSlice: '🩻 Slice View',
    compare: '⚖️ Compare',
    quizThis: '🎯 Quiz This View',
    atlasControls: '🧬 Clinical Atlas Controls',
    inspectorTitle: '📋 Clinical & Surgical Inspector',
  },
  bm: {
    atlas: '🧍 Atlas 3D',
    skeleton: '🦴 Rangka',
    surgical: '🔪 Berkhatan',
    skin_hand: '🔬 Organ & ENT',
    blood: '❤️ Darah',
    physio: '💪 Otot/Kimia',
    quiz: '🎯 Laluan Kuiz',
    searchPlaceholder: 'Cari organ, tulang, ENT, atau makmal... (/)',
    view3d: '🧍 Paparan 3D',
    viewSlice: '🩻 Hirisan CT',
    compare: '⚖️ Banding 3D',
    quizThis: '🎯 Kuiz Bab Ini',
    atlasControls: '🧬 Kawalan Atlas Klinikal',
    inspectorTitle: '📋 Pemeriksa Klinikal & Pembedahan',
  },
};

/**
 * 6 Duolingo-Style Structured Medical Study Units mapping directly onto MEDICAL_EXAM_60!
 */
export const STUDY_UNITS = [
  {
    id: 'u1_spotter',
    unitNum: 1,
    icon: '🎯',
    title: 'Unit 1 · 3D Dissection Spotter',
    titleBm: 'Unit 1 · Pengecaman Organ 3D',
    subtitle: 'Oxbridge Steeplechase — Click 12 real NIH organs in 3D',
    ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    color: '#0284c7',
  },
  {
    id: 'u2_cardio',
    unitNum: 2,
    icon: '❤️',
    title: 'Unit 2 · Cardiovascular & Blood',
    titleBm: 'Unit 2 · Kardiovaskular & Darah',
    subtitle: 'Cardiac output, valves, Frank-Starling, DVT/PE & baroreceptors',
    ids: [13, 14, 15, 16, 17, 18, 19, 20],
    color: '#dc2626',
  },
  {
    id: 'u3_resp',
    unitNum: 3,
    icon: '🫁',
    title: 'Unit 3 · Respiratory & Breathing',
    titleBm: 'Unit 3 · Respiratori & Pernafasan',
    subtitle: 'Boyle\'s law, phrenic C3–C5, surfactant, Bohr shift & airway',
    ids: [21, 22, 23, 24, 25, 26, 27],
    color: '#ec4899',
  },
  {
    id: 'u4_bone',
    unitNum: 4,
    icon: '🦴',
    title: 'Unit 4 · Osteology & MSK',
    titleBm: 'Unit 4 · Tulang & Otot (MSK)',
    subtitle: '206 bones, Volkmann\'s canals, osteoclasts, Carpal Tunnel & ATP',
    ids: [28, 29, 30, 31, 32, 33, 34, 35, 36],
    color: '#d97706',
  },
  {
    id: 'u5_neuro',
    unitNum: 5,
    icon: '🧠',
    title: 'Unit 5 · Neuro, Eye & ENT',
    titleBm: 'Unit 5 · Neuroanatomi, Mata & ENT',
    subtitle: 'LR6 SO4, papilledema, Rinne test, ossicles, vertigo & CN XII',
    ids: [37, 38, 39, 40, 41, 42, 43, 44, 45],
    color: '#7c3aed',
  },
  {
    id: 'u6_clinical',
    unitNum: 6,
    icon: '🩺',
    title: 'Unit 6 · GI, Renal, Skin & Surgery',
    titleBm: 'Unit 6 · GI, Buah Pinggang, Kulit & Surgeri',
    subtitle: 'Portal triad, ADH, McBurney\'s, burns, DPNB & surgical safety',
    ids: [46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60],
    color: '#16a34a',
  },
];

export const MEDICAL_RANKS = [
  { minXp: 0, title: 'Foundation Cadet', badge: '🌱' },
  { minXp: 100, title: 'Pre-Clinical Scholar', badge: '📘' },
  { minXp: 250, title: 'Clinical Clerk', badge: '🩺' },
  { minXp: 420, title: 'House Officer (HO)', badge: '🏥' },
  { minXp: 550, title: 'Senior Consultant', badge: '🏆' },
];


/**
 * Compact Critical Physiology, Enzymes & NHS Clinical Quick-Notes per Organ
 * Concise pocket-card pearls (key enzymes/hormones, core job, NHS critical alert)
 */
export const CLINICAL_QUICK_NOTES = {
  heart: {
    job: 'Pumps ~5 L/min (~7,200 L/day) through pulmonary & systemic circuits.',
    enzymes: 'hs-Troponin I/T (NHS #1 heart-attack biomarker!), CK-MB, BNP / ANP (natriuretic peptides).',
    nhs: 'NHS Acute Coronary Syndrome: urgent 12-lead ECG + serial high-sensitivity Troponin + Aspirin 300 mg.',
  },
  liver: {
    job: 'Metabolism, toxin clearance, glycogen storage, bile synthesis & plasma protein production.',
    enzymes: 'ALT & AST (hepatocellular injury), ALP & GGT (biliary obstruction), CYP450 detox enzymes, Clotting factors II·VII·IX·X.',
    nhs: 'NHS LFT Pattern: ↑ALT/AST = hepatitis/paracetamol toxicity; ↑ALP/GGT = gallstone obstruction (treat paracetamol overdose with NAC!).',
  },
  pancreas: {
    job: 'Dual gland: digests fats/carbs/protein (exocrine) + controls blood sugar (endocrine).',
    enzymes: 'Lipase & Amylase, Trypsinogen/Chymotrypsinogen (exocrine); Insulin (β-cells), Glucagon (α-cells), Somatostatin (δ-cells).',
    nhs: 'NHS Acute Pancreatitis: Serum Lipase >3× normal + severe epigastric pain radiating to back (causes: "I GET SMASHED" — Gallstones & Alcohol #1!).',
  },
  lung: {
    job: 'Alveolar O₂/CO₂ exchange (~70 m² surface area) + acid-base pH balance.',
    enzymes: 'ACE (Angiotensin-Converting Enzyme in pulmonary capillaries converts Ang I → Ang II!), Carbonic Anhydrase, DPPC Surfactant.',
    nhs: 'NHS Respiratory Alert: Target SpO₂ 94–98% (88–92% in COPD patients to avoid CO₂ retention!).',
  },
  brain: {
    job: 'Central command (~86B neurons) consuming 20% of body O₂ & glucose.',
    enzymes: 'Acetylcholinesterase (AChE), Tyrosine Hydroxylase (Dopamine/Noradrenaline), Glutamate (excitatory) vs. GABA (inhibitory).',
    nhs: 'NHS Stroke FAST: Face, Arms, Speech, Time → urgent non-contrast CT head to rule out bleed before thrombolysis (<4.5 h).',
  },
  kidney_left: {
    job: 'Filters ~180 L/day plasma, balances Na⁺/K⁺/water/pH, and regulates blood pressure.',
    enzymes: 'Renin (RAAS BP control), Erythropoietin / EPO (RBC production), 1α-Hydroxylase (activates Vitamin D → Calcitriol).',
    nhs: 'NHS AKI Alert: Monitor eGFR, Creatinine & Potassium — severe hyperkalemia (>6.5 mmol/L + peaked T waves) needs IV Calcium Gluconate!',
  },
  kidney_right: {
    job: 'Filters ~180 L/day plasma, excretes urea/creatinine, and maintains electrolyte homeostasis.',
    enzymes: 'Renin (juxtaglomerular cells), EPO (stimulates red bone marrow), 1α-Hydroxylase (active Vitamin D).',
    nhs: 'NHS Renal Colic: Non-contrast CT KUB is gold standard; infected obstructed stone = urological emergency!',
  },
  small_intestine: {
    job: 'Absorbs >90% of nutrients (Iron in Duodenum, Folate in Jejunum, Vitamin B12 & bile salts in Terminal Ileum).',
    enzymes: 'Brush-border Lactase, Maltase, Sucrase, Enterokinase (activates trypsinogen); hormones CCK, Secretin & GIP.',
    nhs: 'NHS Celiac Screen: Anti-tTG IgA antibody while eating gluten — villous atrophy causes iron/folate deficiency.',
  },
  large_intestine: {
    job: 'Absorbs water & electrolytes, ferments fiber via gut microbiome, and synthesizes Vitamin K & B vitamins.',
    enzymes: 'Microbial β-glucosidase & short-chain fatty acid (butyrate) pathways nourishing colonocytes.',
    nhs: 'NHS Bowel Screening: FIT (fecal immunochemical test) detects occult blood early for colorectal cancer.',
  },
  bladder: {
    job: 'Stores 400–600 mL urine at low pressure via stretchable urothelium + Detrusor smooth muscle.',
    enzymes: 'Urine dipstick biomarkers: Leukocyte Esterase & Nitrites (Gram-negative E. coli UTI!).',
    nhs: 'NHS Red Flag: Painless visible hematuria in adults >45 requires urgent 2-week-wait cystoscopy to exclude bladder cancer.',
  },
  spleen: {
    job: 'Filters worn-out red blood cells & mounts rapid IgM defense against encapsulated bacteria.',
    enzymes: 'Heme Oxygenase (breaks down hemoglobin heme → biliverdin → bilirubin) + splenic macrophages.',
    nhs: 'NHS Post-Splenectomy Rule: Lifelong infection awareness + SHiN vaccines (Pneumococcal, Hib, Meningococcal) & annual flu jab!',
  },
  thymus: {
    job: 'Educates & matures T-lymphocytes (positive & negative selection preventing autoimmunity).',
    enzymes: 'Thymosin & Thymopoietin hormones (involutes into fatty tissue after puberty).',
    nhs: 'NHS Link: Always order chest CT for Thymoma in newly diagnosed Myasthenia Gravis.',
  },
  prostate: {
    job: 'Produces ~30% of mildly acidic/alkaline seminal fluid nourishing & liquefying semen.',
    enzymes: 'PSA (Prostate-Specific Antigen — serine protease liquefying semen), Prostatic Acid Phosphatase, 5α-Reductase (T → DHT).',
    nhs: 'NHS Urology: Raised PSA can reflect BPH, UTI, prostatitis, or cancer — multiparametric MRI now guides biopsy.',
  },
  uterus: {
    job: 'Houses & nourishes a developing fetus; cyclic endometrium responds to Estrogen & Progesterone.',
    enzymes: 'Prostaglandins (PGF2α drives menstrual & labor contractions), Oxytocin receptors, Matrix Metalloproteinases.',
    nhs: 'NHS Cervical Screening: Primary HPV testing prevents >70% of cervical cancers (plus HPV vaccination!).',
  },
  ovary_left: {
    job: 'Releases mature oocyte each cycle & secretes Estrogen, Progesterone & Inhibin.',
    enzymes: 'Aromatase (converts androgens → Estrogen!), regulated by pituitary FSH & LH.',
    nhs: 'NHS Emergency: Always perform urine β-hCG in women of childbearing age with acute lower abdominal pain!',
  },
  ovary_right: {
    job: 'Releases mature oocyte & synthesizes sex steroids; right ovary sits near the appendix.',
    enzymes: 'Aromatase, 17α-Hydroxylase, Estrogen & Progesterone (corpus luteum).',
    nhs: 'NHS Differential: Right iliac fossa pain in females = check Appendicitis vs. Ovarian Torsion vs. Ectopic Pregnancy.',
  },
  trachea: {
    job: 'Conducts warmed, humidified, filtered air via pseudostratified ciliated epithelium.',
    enzymes: 'Mucociliary escalator + Lysozyme & secretory IgA protecting lower airways from microbes.',
    nhs: 'NHS Airway Safety: Keep endotracheal tube tip 3–5 cm above the Carina (T4–T5) on chest X-ray.',
  },
  larynx: {
    job: 'Voice production (vocal cords) + reflexive airway sphincter preventing aspiration.',
    enzymes: 'Protective cough reflex mediated by Superior Laryngeal Nerve (sensory) & Recurrent Laryngeal Nerve (motor).',
    nhs: 'NHS Red Flag: Persistent unexplained hoarseness >3 weeks in smokers >45 requires urgent ENT laryngoscopy.',
  },
  spinal_cord: {
    job: 'Relays ascending sensory & descending motor tracts + rapid spinal reflexes.',
    enzymes: 'Glycine & GABA (inhibitory interneurons), Acetylcholine (lower motor neurons at neuromuscular junction).',
    nhs: 'NHS Emergency: Cauda Equina Syndrome (saddle numbness + bladder/bowel loss) requires immediate emergency MRI & decompression!',
  },
  pelvis: {
    job: 'Transmits axial spine load to lower limbs, protects pelvic viscera & contains active Red Bone Marrow.',
    enzymes: 'Alkaline Phosphatase / ALP (osteoblast bone-building marker) & PTH/Calcitonin/Vitamin D calcium regulation.',
    nhs: 'NHS Trauma: Pelvic binder around Greater Trochanters immediately in suspected unstable pelvic fracture!',
  },
  sternum: {
    job: 'Protects heart & great vessels anteriorly; lifelong site of active Red Bone Marrow hematopoiesis.',
    enzymes: 'Bone ALP & hematopoiesis growth factors (EPO, G-CSF) inside trabecular red marrow.',
    nhs: 'NHS CPR Landmark: Place heel of hand on the lower half of the Sternal Body (center of chest, 5–6 cm depth, 100–120/min).',
  },
  knee_left: {
    job: 'Weight-bearing synovial hinge joint cushioned by menisci & hyaline cartilage.',
    enzymes: 'Hyaluronic Acid & Lubricin in synovial fluid; Matrix Metalloproteinases (MMPs degrade cartilage in Osteoarthritis!).',
    nhs: 'NHS Ottawa Knee Rules: Guides when an acute knee injury requires X-ray (age ≥55, isolated patellar/fibular head tenderness, unable to flex 90° or walk 4 steps).',
  },
  knee_right: {
    job: 'Weight-bearing synovial hinge joint stabilized by ACL, PCL, MCL & LCL ligaments.',
    enzymes: 'Hyaluronic Acid & Lubricin (frictionless joint glide); Collagen Type II in hyaline articular cartilage.',
    nhs: 'NHS Septic Arthritis Alert: Hot, swollen, acutely painful joint with fever = urgent joint aspiration before antibiotics!',
  },
};
