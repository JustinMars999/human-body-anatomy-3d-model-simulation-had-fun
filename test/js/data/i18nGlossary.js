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
    nervous: '🧠 Nervous',
    surgical: '🔪 Circumcision',
    skin_hand: '🔬 Organs & ENT',
    blood: '❤️ Blood',
    physio: '💪 Physio & GI',
    quiz: '🎯 Study Path',
    searchPlaceholder: 'Search any organ, bone, nerve, ENT, or lab... (/)',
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
    nervous: '🧠 Saraf',
    surgical: '🔪 Berkhatan',
    skin_hand: '🔬 Organ & ENT',
    blood: '❤️ Darah',
    physio: '💪 Otot & GI',
    quiz: '🎯 Laluan Kuiz',
    searchPlaceholder: 'Cari organ, tulang, saraf, ENT, atau makmal... (/)',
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
 * Compact Critical Physiology, Enzymes & NHS (UK) / KKM (MOH Malaysia) Clinical Quick-Notes per Organ
 * Concise pocket-card pearls (key enzymes/hormones, core job, NHS/NICE & KKM CPG alerts)
 */
export const CLINICAL_QUICK_NOTES = {
  heart: {
    job: 'Pumps ~5 L/min (~7,200 L/day) through pulmonary & systemic circuits.',
    enzymes: 'hs-Troponin I/T (NHS #1 heart-attack biomarker!), CK-MB, BNP / ANP (natriuretic peptides).',
    nhs: 'NHS NG185 / KKM CPG STEMI: Urgent 12-lead ECG + hs-Troponin + Aspirin 300 mg + P2Y12. Primary PCI ≤90 min direct (≤120 min transfer), or Fibrinolysis ≤30 min Door-to-Needle (+ pharmaco-invasive transfer)!',
  },
  liver: {
    job: 'Metabolism, toxin clearance, glycogen storage, bile synthesis & plasma protein production.',
    enzymes: 'ALT & AST (hepatocellular injury), ALP & GGT (biliary obstruction), CYP450 detox enzymes, Clotting factors II·VII·IX·X.',
    nhs: 'NHS / KKM LFT Pattern: ↑ALT/AST = hepatitis/paracetamol toxicity (treat with NAC!); ↑ALP/GGT = biliary obstruction. KKM Dengue Alert: Tender hepatomegaly >2 cm + raised Hct/falling platelets = Critical Phase Warning Sign!',
  },
  pancreas: {
    job: 'Dual gland: digests fats/carbs/protein (exocrine) + controls blood sugar (endocrine).',
    enzymes: 'Lipase & Amylase, Trypsinogen/Chymotrypsinogen (exocrine); Insulin (β-cells), Glucagon (α-cells), Somatostatin (δ-cells).',
    nhs: 'NHS Acute Pancreatitis: Serum Lipase >3× normal + severe epigastric pain radiating to back (causes: "I GET SMASHED" — Gallstones & Alcohol #1!).',
  },
  lung: {
    job: 'Alveolar O₂/CO₂ exchange (~70 m² surface area) + acid-base pH balance.',
    enzymes: 'ACE (Angiotensin-Converting Enzyme in pulmonary capillaries converts Ang I → Ang II!), Carbonic Anhydrase, DPPC Surfactant.',
    nhs: 'NHS / KKM Respiratory: Target SpO₂ 94–98% (88–92% in COPD). KKM/MTS Asthma CPG (2025): NO SABA-only monotherapy — use ICS-containing therapy (ICS-formoterol)! CAP severity: CURB-65.',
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
    nhs: 'NHS / KKM Bowel Screening: FIT / iFOBT (fecal immunochemical test) detects occult blood early for colorectal cancer.',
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
    nhs: 'NHS / KKM Cervical Screening: Primary HPV testing prevents >70% of cervical cancers (alongside HPV vaccination!).',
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


/**
 * Compact Critical Bio, Enzymes & NHS Quick-Notes for ALL Other 5 Tabs
 * (Skeleton, Circumcision, Organs & ENT, Blood, Muscle/Chem)
 */
export const MODULE_QUICK_NOTES = {
  full_skeleton: {
    unit: 'u4_bone',
    job: 'Structural frame (206 bones), organ shield, Ca²⁺/PO₄³⁻ mineral bank & blood-cell factory.',
    enzymes: 'Bone Alkaline Phosphatase (ALP — osteoblast activity), PTH, Calcitonin & Active Vitamin D (Calcitriol).',
    nhs: 'NHS / KKM CPG Osteoporosis: DEXA scan T-score ≤ -2.5; hip fracture requires surgery within 36 hours (NICE)!',
  },
  skull_bones: {
    unit: 'u4_bone',
    job: '22 interlocking bones shielding brain & special senses (Mandible is the only synovial mobile joint).',
    enzymes: 'Intramembranous ossification (osteoblasts + osteocalcin) fuses fontanelles by 18–24 months.',
    nhs: 'NHS Head Injury (NICE): Urgent CT head if GCS <13, raccoon eyes / Battle\'s sign (base-of-skull fracture), or >1 vomit!',
  },
  spine_pelvis: {
    unit: 'u4_bone',
    job: '33 vertebrae shield spinal cord & transmit axial weight into the pelvic ring & hips.',
    enzymes: 'Proteoglycans (aggrecan) & Type II collagen hydrate intervertebral discs (dehydrate with age → disc prolapse!).',
    nhs: 'NHS Red Flag: Back pain + saddle numbness / urinary retention = emergency MRI for Cauda Equina Syndrome!',
  },
  ribcage_shoulder: {
    unit: 'u4_bone',
    job: 'Protects heart/lungs & expands chest volume via external intercostals & diaphragm.',
    enzymes: 'Hyaline costal cartilage chondrocytes (Type II collagen) allow flexible bucket-handle breathing motion.',
    nhs: 'NHS Chest Trauma: Flail chest (≥2 adjacent ribs fractured in ≥2 places) causes paradoxical breathing — high-flow O₂ + analgesia!',
  },
  hand_bones: {
    unit: 'u4_bone',
    job: '27 articulated bones enabling fine pincer grip & thumb opposition.',
    enzymes: 'Scaphoid retrograde blood supply (radial artery) — osteoblast repair fails if missed → Avascular Necrosis!',
    nhs: 'NHS Wrist Trauma: Anatomical snuffbox tenderness with normal initial X-ray STILL requires thumb spica splint + repeat imaging!',
  },
  foot_bones: {
    unit: 'u4_bone',
    job: '26 bones forming shock-absorbing medial, lateral & transverse weight-bearing arches.',
    enzymes: 'Subchondral bone remodeling (Wolff\'s Law: osteocytes align trabeculae along mechanical load lines!).',
    nhs: 'NHS Ottawa Ankle/Foot Rules: X-ray foot if tenderness over Navicular, base of 5th Metatarsal, or unable to walk 4 steps!',
  },
  long_bone: {
    unit: 'u4_bone',
    job: 'Weight-bearing lever (Diaphysis) + hematopoiesis (Red Marrow) + fat reserve (Yellow Marrow).',
    enzymes: 'RANKL / OPG signaling balances Osteoclast resorption vs. Osteoblast bone formation; GH & IGF-1 drive growth plates.',
    nhs: 'NHS Pediatric Orthopedics: Salter-Harris fractures across the Epiphyseal Growth Plate require accurate reduction to prevent limb shortening!',
  },
  osteon: {
    unit: 'u4_bone',
    job: 'Microscopic cortical cylinders resisting compressive & torsional fracture stress.',
    enzymes: 'Osteoclasts secrete H⁺ (carbonic anhydrase II) & Cathepsin K to dissolve hydroxyapatite [Ca₁₀(PO₄)₆(OH)₂].',
    nhs: 'NHS / KKM Osteoporosis (Alendronate): Bisphosphonates inhibit bone resorption by INDUCING osteoclast apoptosis — first-line therapy!',
  },
  surgical: {
    unit: 'u6_clinical',
    job: 'Resects tight/diseased prepuce while preserving a 5 mm mucosal cuff & intact glans perfusion.',
    enzymes: 'Lidocaine blocks voltage-gated Na⁺ channels on Dorsal Penile Nerve (NEVER add Adrenaline → α₁ end-artery ischemia!).',
    nhs: 'NHS/BAUS Protocol: Day-case procedure; urgent review for persistent bleeding, inability to pass urine, or spreading cellulitis/fever.',
  },
  skin_histology: {
    unit: 'u6_clinical',
    job: 'Waterproof immune barrier, UV shield, touch sensor & primary thermoregulator.',
    enzymes: 'Tyrosinase (Melanin synthesis), Dermcidin (antimicrobial sweat peptide), 7-dehydrocholesterol → Vitamin D3 via UVB!',
    nhs: 'NHS / KKM Burns: Parkland Formula (4 mL × kg × %TBSA Hartmann’s) if ≥15% adult (≥10% child); first aid: cool running water 20 min!',
  },
  hand_wrist: {
    unit: 'u4_bone',
    job: 'Carpal Tunnel channels 9 flexor tendons + Median Nerve beneath the Transverse Carpal Ligament.',
    enzymes: 'Synovial sheath Hyaluronic Acid lubricates flexor tendon gliding; swelling compresses Median Nerve axons.',
    nhs: 'NHS Carpal Tunnel: Nighttime wrist splint first-line; steroid injection or surgical ligament release if thenar wasting develops!',
  },
  leg_knee: {
    unit: 'u4_bone',
    job: 'Stabilizes locomotion via ACL/PCL/MCL/LCL ligaments & delivers arterial blood to the foot.',
    enzymes: 'MMP enzymes break down joint cartilage in Osteoarthritis; Myoglobin & Creatine Kinase fuel quadriceps/calf muscle.',
    nhs: 'NHS Vascular Emergency: Acute Compartment Syndrome ("Pain out of proportion" on passive stretch) = emergency fasciotomy!',
  },
  female_repro: {
    unit: 'u6_clinical',
    job: 'Ovulation, fertilization (Ampulla), implantation (Endometrium) & gestation.',
    enzymes: 'Aromatase (Estrogen), Progesterone, FSH/LH surge, β-hCG (maintains Corpus Luteum in early pregnancy).',
    nhs: 'NHS Gynecology Emergency: Positive β-hCG + unilateral pelvic pain/bleeding = urgent transvaginal ultrasound to exclude Ectopic Pregnancy!',
  },
  male_repro: {
    unit: 'u6_clinical',
    job: 'Spermatogenesis & testosterone synthesis (~2°C cooler inside scrotum) + semen transport.',
    enzymes: '5α-Reductase (Testosterone → DHT), PSA (liquefies semen), Aromatase, LH (Leydig cells) & FSH (Sertoli cells).',
    nhs: 'NHS Urology Emergency: Sudden severe unilateral scrotal pain + absent cremasteric reflex = emergency surgery within 6 hours for Testicular Torsion!',
  },
  eye_3d: {
    unit: 'u5_neuro',
    job: 'Refracts light through Cornea & Lens onto Fovea photoreceptors (Rods & Cones).',
    enzymes: 'Rhodopsin (Vitamin A retinal isomerization!), Carbonic Anhydrase (produces aqueous humor — blocked by Acetazolamide in Glaucoma!).',
    nhs: 'NHS Ophthalmology Emergency: Rock-hard red eye + halos around lights + severe headache/vomiting = Acute Angle-Closure Glaucoma!',
  },
  ear_3d: {
    unit: 'u5_neuro',
    job: 'Converts sound pressure waves (Cochlea) & head motion (Semicircular Canals) into CN VIII signals.',
    enzymes: 'Cochlear stria vascularis Na⁺/K⁺-ATPase maintains high-K⁺ Endolymph (+80 mV endocochlear potential!).',
    nhs: 'NHS ENT Red Flag: Sudden unexplained unilateral Sensorineural Hearing Loss (<72 h) requires urgent oral corticosteroids!',
  },
  nose_mouth_3d: {
    unit: 'u5_neuro',
    job: 'Warms/filters inhaled air, detects smell (CN I), initiates digestion & protects airway via Epiglottis.',
    enzymes: 'Salivary α-Amylase (starts starch digestion!), Lingual Lipase, Lysozyme & secretory IgA (oral mucosal immunity).',
    nhs: 'NHS Epistaxis First Aid: Sit upright, lean FORWARD, pinch soft lower nose 10–15 min (never tilt head back!).',
  },
  blood: {
    unit: 'u2_cardio',
    job: 'Delivers O₂, glucose & hormones to all tissues while clearing CO₂, lactate & urea.',
    enzymes: 'Hemoglobin [Hb(O₂)₄], eNOS (Nitric Oxide vasodilation), Thrombin & Factor Xa (coagulation), Plasmin (clot lysis).',
    nhs: 'NICE (NG51/NG240) & KKM Sepsis: NEWS2 ≥5 escalate! IV antibiotics ≤1 h for highest-risk/red-flag/meningococcal (1–3 h to clarify/target in moderate risk); give smaller tailored IV fluid boluses & reassess!',
  },
  muscle: {
    unit: 'u4_bone',
    job: 'Generates joint movement & thoracic breathing via sarcomere contraction.',
    enzymes: 'Myosin ATPase, Creatine Kinase (CK — spikes in Rhabdomyolysis!), SERCA Ca²⁺ pump & Lactate Dehydrogenase.',
    nhs: 'NHS Breathing / MSK Alert: Diaphragm paralysis (C3–C5 injury) causes paradoxical abdominal breathing & acute respiratory failure!',
  },
  ankle_gait: {
    unit: 'u4_bone',
    job: 'Class 2 Lever plantarflexion via Triceps Surae & Achilles Tendon + Hicks’ Windlass arch stabilization via Plantar Fascia.',
    enzymes: 'Myosin ATPase & Type I Collagen cross-linking (Achilles withstands 3–6× bodyweight during running push-off!).',
    nhs: 'NHS / BOFAS Ortho Alert: Sudden "pop" + Positive Simmonds–Thompson Test = Acute Achilles Rupture. Modern functional equinus boot rehab (graduated wedges) matches surgery re-rupture rates with lower infection risk!',
  },
  jaw_tmj: {
    unit: 'u5_neuro',
    job: 'Hinge + gliding Temporomandibular Joint (TMJ) mastication powered by Masseter, Temporalis & Pterygoids (CN V3).',
    enzymes: 'Myosin ATPase + Synovial Hyaluronic Acid cushioning the fibrocartilaginous TMJ articular disc.',
    nhs: 'NHS Maxillofacial Alert: Anterior TMJ dislocation locks the jaw WIDE OPEN (condyle anterior to articular eminence) — reduce downward & backward with thumbs wrapped!',
  },
  hip_flexion: {
    unit: 'u4_bone',
    job: 'Ball-and-socket Acetabular Hip Joint flexion (Iliopsoas), extension (Gluteus Maximus) & pelvic leveling (Gluteus Medius).',
    enzymes: 'Myosin ATPase & Creatine Kinase; hip capsule nourished by Medial & Lateral Femoral Circumflex Arteries.',
    nhs: 'NHS Ortho Exam: Positive Trendelenburg Sign (contralateral pelvic drop on single-leg stance) = Ipsilateral Superior Gluteal Nerve / Gluteus Medius weakness!',
  },
  gas_exchange: {
    unit: 'u3_resp',
    job: 'Passive O₂ uptake & CO₂ elimination across the ultra-thin 0.5 μm alveolar–capillary membrane.',
    enzymes: 'RBC Carbonic Anhydrase (CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻), 2,3-BPG (shifts O₂ curve RIGHT for tissue unloading!).',
    nhs: 'NHS ABG Critical Values: Normal pH 7.35–7.45 · PaCO₂ 4.7–6.0 kPa · PaO₂ >10.5 kPa · HCO₃⁻ 22–26 mmol/L.',
  },
  muscle_atp: {
    unit: 'u4_bone',
    job: 'Converts motor neuron action potentials into actin–myosin cross-bridge force.',
    enzymes: 'Acetylcholinesterase (AChE clears ACh in synapse), Myosin ATPase (ATP hydrolysis resets myosin head!).',
    nhs: 'NHS Pharmacology Link: Pyridostigmine (AChE inhibitor) boosts synaptic ACh to treat Myasthenia Gravis weakness!',
  },
  brain_3d: {
    unit: 'u5_neuro',
    job: 'Central command (~86 billion neurons, 141 mapped Allen regions) controlling cognition, motor output, memory & vital autonomic drive.',
    enzymes: 'Acetylcholinesterase (AChE), Tyrosine Hydroxylase (Dopamine/NA), GAD (Glutamate → GABA), Monoamine Oxidase (MAO).',
    nhs: 'NHS Stroke FAST Protocol: Urgent non-contrast CT head immediately to rule out hemorrhage before IV thrombolysis (<4.5 h) or thrombectomy!',
  },
  cns_pns: {
    unit: 'u5_neuro',
    job: 'Connects Brain & Spinal Cord (CNS) to limbs and viscera via 12 Cranial & 31 Spinal Nerve pairs (Motor Efferent + Sensory Afferent).',
    enzymes: 'Choline Acetyltransferase (ChAT — ACh synthesis in motor/parasympathetic axons), Noradrenaline in sympathetic postganglionics.',
    nhs: 'NHS Spinal Emergency: Bilateral sciatica + saddle anesthesia + urinary retention = Cauda Equina Syndrome (emergency MRI & surgical decompression!).',
  },
  neuron_synapse: {
    unit: 'u5_neuro',
    job: 'Propagates all-or-none Action Potentials via Saltatory Conduction (~120 m/s) across Nodes of Ranvier & triggers synaptic vesicle release.',
    enzymes: 'Na⁺/K⁺-ATPase pump (maintains -70 mV resting potential!), Voltage-Gated Na⁺/Ca²⁺ channels, AChE & Synaptotagmin.',
    nhs: 'NHS Multiple Sclerosis (NICE): Autoimmune CNS oligodendrocyte demyelination slows conduction; acute relapses treated with high-dose Methylprednisolone!',
  },
  gi_tract: {
    unit: 'u6_clinical',
    job: 'Mechanical + enzymatic breakdown of food from Mouth → Esophagus → Stomach → Duodenum → Small & Large Intestine, absorbing >90% of nutrients.',
    enzymes: 'Salivary α-Amylase (mouth), Pepsin + HCl + Intrinsic Factor (stomach), Bile Salts (fat emulsification), Pancreatic Lipase/Amylase/Trypsin & Brush-Border Enterokinase!',
    nhs: 'NHS GI Red Flags (2WW): Dysphagia (difficulty swallowing), unintentional weight loss, or iron-deficiency anemia >55 requires urgent upper GI endoscopy!',
  },
  villus_micro: {
    unit: 'u6_clinical',
    job: 'Finger-like mucosal projections (~600× surface area!) absorbing Glucose & Amino Acids into Hepatic Portal blood and Fats (Chylomicrons) into Lymphatic Lacteals.',
    enzymes: 'Brush-border Lactase, Maltase, Sucrase, Aminopeptidases & SGLT1 (Na⁺-glucose co-transporter — basis of WHO Oral Rehydration Therapy!).',
    nhs: 'NHS Celiac Disease (NICE): Screen with total IgA + Anti-tTG IgA while patient is eating gluten; duodenal biopsy shows Villous Atrophy & Crypt Hyperplasia!',
  },
  liver_bile: {
    unit: 'u6_clinical',
    job: 'Synthesizes ~800 mL/day of green Bile (fat emulsification), detoxifies blood via CYP450, converts toxic Ammonia → Urea, stores Glycogen & makes Clotting Factors.',
    enzymes: 'ALT & AST (hepatocyte injury), ALP & GGT (bile duct obstruction), UDP-Glucuronosyltransferase (conjugates Bilirubin → water-soluble!) & CYP450.',
    nhs: 'NHS Biliary Emergency (Charcot\'s Triad): RUQ Pain + Fever/Rigors + Jaundice = Ascending Cholangitis (urgent IV antibiotics + ERCP decompression!).',
  },
  renal_urinary: {
    unit: 'u6_clinical',
    job: 'Filters ~180 L/day plasma (GFR 125 mL/min) into ~1.5 L/day urine, regulates BP (RAAS), acid-base pH, electrolytes & stores urine safely in the Bladder.',
    enzymes: 'Renin (JGA cells), Erythropoietin / EPO (stimulates red marrow RBCs), 1α-Hydroxylase (activates Vit D) & ADH-regulated Aquaporin-2 water channels!',
    nhs: 'NHS AKI / Hyperkalemia Alert: Check U&Es (eGFR, Creatinine, K⁺); if K⁺ >6.5 mmol/L with ECG peaked T waves → immediate IV Calcium Gluconate + Insulin-Dextrose!',
  },
  embryology: {
    unit: 'u6_clinical',
    job: '40-week (9-month) human development: Ovulation → Fertilization in Fallopian Ampulla (Day 0) → Zygote/Cleavage/Morula (Days 1–4) → Blastocyst Hatching & Implantation (Days 5–9) → Organogenesis → Cephalic Birth!',
    enzymes: 'Acrosin & Hyaluronidase (sperm penetration), β-hCG (maintains Corpus Luteum until Week 10), Placental Progesterone/hPL, DPPC Lung Surfactant & Oxytocin!',
    nhs: 'NHS Antenatal Essentials (NICE): Take Folic Acid 400 μg/day pre-conception–Week 12 (prevents Spina Bifida!), Dating Scan (~12w), Anomaly Scan (~20w), and Anti-D for Rh-negative mothers!',
  },
  spermatogenesis: {
    unit: 'u6_clinical',
    job: '64–74 day meiotic process inside Seminiferous Tubules converting diploid Spermatogonia (2n=46) into 4 haploid motile Spermatozoa (n=23) maturing in the Epididymis!',
    enzymes: 'FSH → Sertoli Cells (ABP, Inhibin B & Blood-Testis Barrier), LH → Leydig Cells (Testosterone), & Acrosomal Hyaluronidase/Acrosin!',
    nhs: 'NHS Male Fertility / Urology (NICE): Semen analysis checks volume, concentration, motility & morphology; Varicocele (dilated Pampiniform Plexus, left > right) raises scrotal temp >35°C impairing spermatogenesis!',
  },
  endocrine: {
    unit: 'u6_clinical',
    job: 'Master chemical signaling network (Hypothalamus → Pituitary → Thyroid/Adrenals/Pancreas/Gonads) maintaining metabolism, blood glucose, calcium & stress via Negative Feedback!',
    enzymes: 'TSH/T3/T4 (Thyroid Peroxidase), Insulin (β-cells → GLUT4 translocation!) vs. Glucagon (α-cells), Cortisol & Aldosterone (Adrenal Cortex), PTH (Ca²⁺ homeostasis)!',
    nhs: 'NHS Diabetes & Thyroid (NICE): DKA emergency (Glucose >11, Ketones >3, pH <7.3) → IV Fluids + Fixed-Rate Insulin + K⁺! Graves\' Disease shows ↑Free T4 & ↓↓TSH (treat with Carbimazole)!',
  },
  immune: {
    unit: 'u6_clinical',
    job: 'Two-tiered defense: Innate (Macrophages, Neutrophils, Complement) + Adaptive (CD4⁺ Helper T, CD8⁺ Killer T & B-Cell IgG Antibodies + Long-Term Memory Cells)!',
    enzymes: 'Lysozyme, Perforin & Granzyme B (Killer T-Cells), Interleukins (IL-2, IFN-γ), MHC Class I/II antigen presentation & Complement MAC (C5b–C9)!',
    nhs: 'NICE (NG51/NG240) & KKM Sepsis: NEWS2-stratified escalation — antibiotics ≤1 h if high-risk/red-flag (1–3 h to target if moderate risk) + tailored IV fluids! Vaccines build Memory B-Cells preventing severe disease.',
  },
  nail_3d: {
    unit: 'u4_bone',
    job: 'Hard α-keratin plates protecting distal fingers (~3 mm/mo) & toes (~1 mm/mo), enhancing fine pinch grip & acting as a bedside window into systemic disease!',
    enzymes: 'Sulfur-rich α-Keratin cross-linked by Disulfide (S–S) bonds from dividing Nail Matrix keratinocytes!',
    nhs: 'NHS Bedside Nail Signs (OSCE!): Clubbing (lung cancer/IPF/CF), Koilonychia spoon nails (Iron-deficiency anemia!), Splinter hemorrhages (Endocarditis), Capillary Refill <2s!',
  },
  hair_3d: {
    unit: 'u4_bone',
    job: 'Keratinized thermal & UV protective fibers growing in cycles (Anagen 2–6 yr → Catagen → Telogen) from Dermal Papilla-nourished Follicles with Sebaceous oil lubrication!',
    enzymes: '5α-Reductase (converts Testosterone → DHT miniaturizing scalp follicles!), Tyrosinase (synthesizes Eumelanin/Pheomelanin pigment in Cortex!) & Disulfide S–S bonds!',
    nhs: 'NHS Dermatology: Alopecia Areata (autoimmune patchy loss, exclamation-mark hairs), Telogen Effluvium (stress/postpartum/iron shedding), & Androgenetic Alopecia (Minoxidil/Finasteride)!',
  },
};
