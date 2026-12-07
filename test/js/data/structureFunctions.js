/**
 * Comprehensive Medical Textbook Knowledge Base for AnatoLab 3D Pro.
 * Maps EVERY organ, tissue layer, cell, gland, nerve, vessel, bone, muscle, valve,
 * and surgical structure across all 13 3D labs to:
 *   - clean display title
 *   - category badge (Organ | Tissue Layer | Cell | Gland & Hormone | Vessel & Blood | Nerve & Brain | Bone & Joint | Muscle & Tendon | Repro & Embryo | Surgical)
 *   - shortFn: crisp 1-line plain-English function for live Hover Callout
 *   - fullFn: detailed physiological mechanism + clinical/exam pearl for Click Study Card
 */

const STRUCTURE_KB = [
  // === INTEGUMENTARY: SKIN, NAILS & HUMAN HAIR ===
  {
    match: /nail plate|keratin shield|hard α-keratin|fingernail|toenail/i,
    cat: 'Tissue Layer',
    shortFn: 'Hard dead α-keratin shield protecting the sensitive fingertip/toe pulp; contains zero nerves or blood vessels.',
    fullFn: 'Compacted dead onychocytes filled with hard sulfur-rich α-keratin. Protects the distal phalanx, enhances fine precision grip, and acts as a clinical window into systemic disease (clubbing in chronic hypoxia, Beau lines after severe illness, koilonychia in iron deficiency).'
  },
  {
    match: /free edge|hyponychium/i,
    cat: 'Tissue Layer',
    shortFn: 'Distal white rim of the nail plate overhanging the fingertip; sealed underneath by the hyponychium.',
    fullFn: 'Appears opaque white because it has detached from the pink vascular nail bed beneath. The underlying hyponychium forms a waterproof keratin seal that blocks bacteria and fungi from entering the nail bed.'
  },
  {
    match: /lunula/i,
    cat: 'Tissue Layer',
    shortFn: 'Pale half-moon at the base of the nail — the visible front edge of the growing Nail Matrix.',
    fullFn: 'Appears white because thick, actively dividing nucleated matrix cells scatter light and hide the pink capillaries underneath. Most prominent on the thumb and hallux (big toe).'
  },
  {
    match: /nail bed/i,
    cat: 'Tissue Layer',
    shortFn: 'Pink, capillary-rich epithelium anchoring the nail plate; used for bedside Capillary Refill (<2s) checks.',
    fullFn: 'Contains longitudinal dermal capillary ridges that give nails their healthy pink color and anchor the sliding nail plate firmly to the finger. Pressing the nail and timing color return (<2 seconds) assesses peripheral perfusion and shock.'
  },
  {
    match: /nail matrix/i,
    cat: 'Tissue Layer',
    shortFn: 'Stem-cell growth root that continuously produces new nail keratin (~3 mm/month hand, ~1 mm/month foot).',
    fullFn: 'Germinative epithelium tucked beneath the proximal nail fold. Mitotic division pushes new keratinized cells distally. Trauma or infection here causes permanent longitudinal nail splits or ridges.'
  },
  {
    match: /distal phalanx|trabecular/i,
    cat: 'Bone & Joint',
    shortFn: 'Fingertip/toe end bone directly beneath the nail bed providing rigid mechanical support.',
    fullFn: 'Cortical bone shell surrounding a spongy trabecular marrow core. Because the nail bed adheres directly to its periosteum with almost no fat cushion, crush injuries cause painful subungual hematomas and tuft fractures.'
  },
  {
    match: /pulp tissue|fat pad/i,
    cat: 'Tissue Layer',
    shortFn: 'Cushioned fibrous fat pad packed with touch receptors that absorbs pressure and gives fingertips grip.',
    fullFn: 'Fibrous septa anchor the palmar skin to the distal phalanx, creating enclosed shock-absorbing fat compartments. Infections in this tight space (felon) cause intense throbbing pain and require urgent drainage.'
  },
  {
    match: /epidermis/i,
    cat: 'Tissue Layer',
    shortFn: 'Waterproof outermost skin barrier (keratinocytes & melanocytes) blocking microbes, UV radiation, and water loss.',
    fullFn: 'Avascular stratified squamous epithelium organized into 4–5 layers (Stratum Basale → Spinosum → Granulosum → Corneum). Melanocytes synthesize UV-shielding melanin; keratinocytes synthesize Vitamin D3 from sunlight.'
  },
  {
    match: /dermis/i,
    cat: 'Tissue Layer',
    shortFn: 'Tough, elastic middle skin layer housing collagen, blood vessels, nerves, hair follicles, and sweat/oil glands.',
    fullFn: 'Dense irregular connective tissue (Type I & III collagen + elastin) giving skin tensile strength and elasticity. Houses thermoregulatory arteriovenous loops, sensory receptors, and skin appendages.'
  },
  {
    match: /hypodermis|subcutaneous|adipose/i,
    cat: 'Tissue Layer',
    shortFn: 'Deep fatty insulation layer that cushions organs, stores energy, and anchors skin to underlying muscle.',
    fullFn: 'Composed of lobules of adipocytes (fat cells) and larger blood vessels. Provides thermal insulation, shock absorption, and the target layer for subcutaneous injections (e.g., insulin, heparin).'
  },
  {
    match: /eccrine/i,
    cat: 'Gland & Hormone',
    shortFn: 'Coiled sweat gland opening directly onto skin pores; cools the body via evaporative sweating.',
    fullFn: 'Innervated by sympathetic cholinergic fibers. Secretes watery, hypotonic NaCl sweat directly onto the epidermis to dissipate core heat during fever, exercise, or hot environments.'
  },
  {
    match: /apocrine/i,
    cat: 'Gland & Hormone',
    shortFn: 'Scent sweat gland in axilla/groin that empties into hair follicles and activates at puberty.',
    fullFn: 'Secretes a lipid- and protein-rich milky fluid into the upper hair follicle. Odorless when secreted; skin bacteria metabolize it into characteristic body odor.'
  },
  {
    match: /sebaceous/i,
    cat: 'Gland & Hormone',
    shortFn: 'Oil gland attached to hair follicles secreting sebum to waterproof and lubricate skin and hair.',
    fullFn: 'Holocrine gland whose cells burst to release antibacterial lipids (sebum). Excess sebum plus keratin plugs and Cutibacterium acnes colonization causes acne vulgaris.'
  },
  {
    match: /arrector pili/i,
    cat: 'Muscle & Tendon',
    shortFn: 'Tiny smooth muscle attached to each hair follicle; contracts during cold or fear to cause goosebumps.',
    fullFn: 'Controlled involuntarily by the sympathetic nervous system. Contraction pulls the hair shaft upright (piloerection) to trap insulating air and gently squeezes the adjacent sebaceous gland.'
  },
  {
    match: /pacinian/i,
    cat: 'Nerve & Brain',
    shortFn: 'Onion-layered deep dermal nerve ending that detects high-frequency vibration and deep pressure.',
    fullFn: 'Rapidly adapting mechanoreceptor composed of concentric Schwann-cell lamellae surrounding a single sensory axon. Essential for sensing fine surface textures through tools or fingertips.'
  },
  {
    match: /hair shaft|hair follicle|hair bulb/i,
    cat: 'Tissue Layer',
    shortFn: 'Tubular skin mini-organ producing flexible keratin hair strands that insulate and sense light touch.',
    fullFn: 'Cycles continuously through Anagen (2–6 yr active growth), Catagen (regression), and Telogen (resting/shedding). Sensory nerve plexuses around the follicle root detect even the faintest airflow or insect.'
  },
  {
    match: /dermal papilla/i,
    cat: 'Tissue Layer',
    shortFn: 'Vascular signaling core at the base of the hair bulb that feeds nutrients and controls hair thickness & growth.',
    fullFn: 'Capillary-rich mesenchymal bud that delivers oxygen, amino acids, and growth signals to matrix stem cells. Androgenetic miniaturization of this papilla causes pattern hair thinning.'
  },
  {
    match: /cuticle/i,
    cat: 'Tissue Layer',
    shortFn: 'Overlapping roof-tile keratin scales wrapping the outer hair shaft to lock in moisture and shine.',
    fullFn: '6–10 layers of flat dead keratin scales shielding the inner cortex. Heat styling (>180°C) or chemical bleach lifts and cracks these scales, causing frizz, dryness, and split ends.'
  },
  {
    match: /cortex/i,
    cat: 'Tissue Layer',
    shortFn: 'Thick middle core of the hair shaft holding melanin pigment (hair color) and strong keratin fibers.',
    fullFn: 'Makes up ~80% of hair mass. Packed with longitudinal keratin macrofibrils cross-linked by disulfide (S–S) bonds that determine hair strength, curl, and elasticity.'
  },
  {
    match: /medulla/i,
    cat: 'Tissue Layer',
    shortFn: 'Central spongy inner core present in thick terminal hairs (often absent in fine vellus hair).',
    fullFn: 'Air-filled column of loosely packed vacuolated cells running along the axis of coarse scalp and beard hairs.'
  },
  {
    match: /macrofibril|microfibril|protofibril|α-helix|alpha-helix/i,
    cat: 'Cell',
    shortFn: 'Coiled hierarchical α-keratin protein cables bound by disulfide bonds giving hair rope-like tensile strength.',
    fullFn: 'Individual α-helix keratin chains twist into coiled-coil dimers → protofibrils → microfibrils (intermediate filaments) → macrofibrils. Breaking and reforming their disulfide bonds creates permanent waves or straightening.'
  },
  {
    match: /hallux|2nd toe|3rd toe|4th toe|5th.*toe|forefoot|real nih.*hand|human hand/i,
    cat: 'Organ',
    shortFn: 'Anatomical distal limb extremity specialized for fine manipulation (hand) or weight-bearing balance (foot).',
    fullFn: 'Inspect dorsal nail plates, lunulae, proximal/lateral nail folds, and distal phalangeal alignment. Rotate 360° to compare fingernail (~3 mm/mo) and toenail (~1 mm/mo) clinical anatomy.'
  },

  // === HEART, BLOOD & ELECTRICAL CONDUCTION ===
  {
    match: /sa node|sinoatrial/i,
    cat: 'Nerve & Brain',
    shortFn: 'Heart’s natural pacemaker in the right atrium; fires rhythmic impulses at 60–100 BPM (P wave on ECG).',
    fullFn: 'Specialized autorhythmic cardiomyocytes in the upper right atrium near the SVC opening. Spontaneously depolarizes fastest to set Normal Sinus Rhythm; modulated by vagus nerve (slows) and sympathetic nerves (accelerates).'
  },
  {
    match: /av node|atrioventricular/i,
    cat: 'Nerve & Brain',
    shortFn: 'Electrical gatekeeper that delays the signal ~0.12s (PR interval) so atria finish emptying before ventricles pump.',
    fullFn: 'Located in the lower interatrial septum (Triangle of Koch). Prevents dangerously fast atrial rhythms (like AFib) from conducting 1:1 to the ventricles; complete failure causes 3rd-degree AV Block.'
  },
  {
    match: /bundle of his|bundle branch/i,
    cat: 'Nerve & Brain',
    shortFn: 'High-speed electrical highway carrying impulses down the interventricular septum to both ventricles.',
    fullFn: 'Splits into Right and Left Bundle Branches to synchronize right and left ventricular depolarization. Blockage widens the QRS complex (>120 ms) on a 12-lead ECG.'
  },
  {
    match: /purkinje/i,
    cat: 'Nerve & Brain',
    shortFn: 'Ultra-fast subendocardial fiber network triggering coordinated bottom-up ventricular contraction (QRS complex).',
    fullFn: 'Large glycogen-rich conducting fibers (~4 m/s velocity) that excite ventricular myocardium from apex upward, squeezing blood efficiently out through the aortic and pulmonary valves.'
  },
  {
    match: /mitral|bicuspid/i,
    cat: 'Organ',
    shortFn: 'Two-leaflet left heart valve preventing oxygenated blood from flowing backward into the left atrium (S1 "Lub").',
    fullFn: 'Closes briskly at the start of ventricular systole alongside the tricuspid valve to create the S1 ("Lub") heart sound. Mitral regurgitation produces a holosystolic murmur radiating to the axilla.'
  },
  {
    match: /tricuspid/i,
    cat: 'Organ',
    shortFn: 'Three-leaflet right heart valve keeping venous blood moving forward from right atrium to right ventricle (S1 "Lub").',
    fullFn: 'Prevents backward venous regurgitation during right ventricular systole. Closes together with the mitral valve to generate the S1 heart sound.'
  },
  {
    match: /aortic valve/i,
    cat: 'Organ',
    shortFn: 'Three-cusp outlet valve opening to eject oxygenated blood into the Aorta and snapping shut for S2 ("Dub").',
    fullFn: 'Withstands full systemic arterial pressure (~120/80 mmHg). Calcific aortic stenosis causes a harsh crescendo-decrescendo systolic murmur radiating to the carotid arteries.'
  },
  {
    match: /pulmonary valve/i,
    cat: 'Organ',
    shortFn: 'Three-cusp right outlet valve directing deoxygenated blood to the lungs and closing for S2 ("Dub").',
    fullFn: 'Opens during right ventricular systole to perfuse the pulmonary arteries; closes slightly after the aortic valve during inspiration (physiological S2 splitting).'
  },
  {
    match: /carotid/i,
    cat: 'Vessel & Blood',
    shortFn: 'Major neck artery supplying oxygenated blood directly to the brain; key emergency central pulse check site.',
    fullFn: 'Bifurcates at C4 into Internal Carotid (brain) and External Carotid (face/scalp). Contains the carotid sinus baroreceptor (blood pressure) and carotid body chemoreceptor (blood O₂).'
  },
  {
    match: /aorta|aortic arch/i,
    cat: 'Vessel & Blood',
    shortFn: 'Body’s largest elastic artery distributing high-pressure oxygenated blood from the left ventricle to every organ.',
    fullFn: 'Elastic tunica media expands during systole and recoils during diastole (Windkessel effect) to maintain continuous blood flow and diastolic coronary perfusion.'
  },
  {
    match: /vena cava|\bivc\b|\bsvc\b|\bvein\b|venous/i,
    cat: 'Vessel & Blood',
    shortFn: 'Low-pressure return vessel carrying deoxygenated blood back to the right atrium assisted by one-way valves.',
    fullFn: 'Thin-walled capacitance vessels holding ~65% of total blood volume. Leg veins rely on skeletal muscle contractions ("calf muscle pump") and bicuspid valves to return blood against gravity.'
  },
  {
    match: /pulmonary circuit|pulmonary artery|pulmonary vein/i,
    cat: 'Vessel & Blood',
    shortFn: 'Low-pressure lung loop exchanging CO₂ for fresh O₂ before returning bright-red blood to the left atrium.',
    fullFn: 'Uniquely, pulmonary arteries carry deoxygenated blood (from RV to lungs) while pulmonary veins carry oxygenated blood (from lungs to LA).'
  },
  {
    match: /brachial|radial|femoral|tibial|artery|arterial|cutaneous artery/i,
    cat: 'Vessel & Blood',
    shortFn: 'Muscular oxygenated blood vessel delivering O₂ & nutrients to limbs/tissues; key clinical pulse site.',
    fullFn: 'Thick smooth-muscle wall regulates local blood pressure and tissue perfusion. Brachial artery is used for blood pressure cuffs; radial and dorsalis pedis assess peripheral circulation.'
  },
  {
    match: /red blood cell|erythrocyte|\brbc\b|hemoglobin/i,
    cat: 'Cell',
    shortFn: 'Flexible biconcave disc packed with hemoglobin that transports O₂ from lungs to tissues and CO₂ back.',
    fullFn: 'Anucleate cell (~7.5 µm diameter, 120-day lifespan) containing ~270 million hemoglobin tetramers. Each hemoglobin binds up to 4 O₂ molecules cooperatively (sigmoid O₂ dissociation curve).'
  },
  {
    match: /heart/i,
    cat: 'Organ',
    shortFn: 'Four-chamber muscular double pump driving ~5 L/min of blood through the lungs and entire body.',
    fullFn: 'Right heart pumps deoxygenated blood to the lungs; thick-walled left heart pumps oxygenated blood to the systemic circulation. Cardiac Output = Heart Rate × Stroke Volume.'
  },

  // === ENDOCRINE & IMMUNE SYSTEMS ===
  {
    match: /hypothalamus/i,
    cat: 'Gland & Hormone',
    shortFn: 'Brain’s master homeostasis center; links nervous signals to the Pituitary via releasing hormones (TRH, CRH, GnRH).',
    fullFn: 'Monitors body temperature, blood osmolarity, glucose, and circulating hormone levels. Secretes releasing/inhibiting hormones into the hypophyseal portal system and synthesizes ADH & Oxytocin.'
  },
  {
    match: /pituitary/i,
    cat: 'Gland & Hormone',
    shortFn: 'Pea-sized "Master Gland" at the skull base releasing TSH, ACTH, GH, LH, FSH, Prolactin (Anterior) & ADH/Oxytocin (Posterior).',
    fullFn: 'Sits inside the sella turcica just below the optic chiasm (pituitary adenomas cause bitemporal hemianopia!). Regulated tightly by negative feedback from target-gland hormones.'
  },
  {
    match: /thyroid/i,
    cat: 'Gland & Hormone',
    shortFn: 'Butterfly-shaped neck gland releasing T3 & T4 hormones that set the body’s metabolic speed and heart rate.',
    fullFn: 'Wraps around the anterior trachea below the larynx. T3/T4 raise basal metabolic rate, heat production, and β-adrenergic sensitivity; high T3/T4 inhibit pituitary TSH via negative feedback (disrupted in Graves’ disease).'
  },
  {
    match: /parathyroid/i,
    cat: 'Gland & Hormone',
    shortFn: 'Four rice-sized glands behind the thyroid secreting PTH to raise low blood calcium levels.',
    fullFn: 'Parathyroid Hormone (PTH) increases osteoclast bone resorption, boosts kidney calcium reabsorption, and activates Vitamin D to increase gut calcium absorption.'
  },
  {
    match: /adrenal/i,
    cat: 'Gland & Hormone',
    shortFn: 'Triangular glands atop both kidneys producing Cortisol (stress/glucose), Aldosterone (BP/salt), and Adrenaline.',
    fullFn: 'Outer Cortex makes steroids (Zone GFR: Aldosterone, Cortisol, Androgens); inner Medulla releases Epinephrine & Norepinephrine for instant fight-or-flight responses.'
  },
  {
    match: /pancreatic islet|islet|beta cell|β-cell|β cell/i,
    cat: 'Cell',
    shortFn: 'Endocrine cell cluster in the pancreas where β-cells secrete Insulin (lowers sugar) and α-cells secrete Glucagon.',
    fullFn: 'Islets of Langerhans sense arterial blood glucose directly. High glucose triggers β-cell insulin release; autoimmune destruction of β-cells causes Type 1 Diabetes Mellitus.'
  },
  {
    match: /alpha cell|α-cell|α cell/i,
    cat: 'Cell',
    shortFn: 'Pancreatic islet cell that releases Glucagon during fasting to mobilize stored liver glycogen into glucose.',
    fullFn: 'Prevents hypoglycemia between meals by stimulating hepatic glycogenolysis and gluconeogenesis.'
  },
  {
    match: /glut4|insulin receptor/i,
    cat: 'Cell',
    shortFn: 'Insulin-activated glucose doorway on muscle and fat cell membranes that pulls sugar safely out of the blood.',
    fullFn: 'When insulin binds its tyrosine-kinase receptor, intracellular GLUT4 vesicles fuse with the plasma membrane, rapidly clearing post-meal glucose into cells for ATP energy.'
  },
  {
    match: /negative feedback|feedback loop/i,
    cat: 'Gland & Hormone',
    shortFn: 'Self-balancing thermostat loop: high target hormone (T3/T4 or Cortisol) signals the brain to slow down further release.',
    fullFn: 'Prevents runaway hormone excess. In Graves’ hyperthyroidism, autoimmune TSI antibodies mimic TSH and bypass this brake, pushing T3/T4 high while true pituitary TSH drops near zero.'
  },
  {
    match: /macrophage/i,
    cat: 'Cell',
    shortFn: 'Innate "big eater" immune cell that engulfs pathogens (phagocytosis) and displays antigen flags on MHC-II to T-cells.',
    fullFn: 'First-responder phagocyte patrolling tissues. Bridges innate and adaptive immunity by digesting microbes and presenting peptide antigens on MHC Class II to activate CD4+ Helper T-cells.'
  },
  {
    match: /cd4|t-cell|helper t/i,
    cat: 'Cell',
    shortFn: 'Adaptive immune "General" that recognizes MHC-II antigens and secretes cytokines to activate B-cells & killer T-cells.',
    fullFn: 'Matures in the Thymus. Once activated by an antigen-presenting macrophage, CD4+ Helper T-cells release IL-2 and IL-4 to trigger B-cell cloning and massive antibody production.'
  },
  {
    match: /b-cell|plasma cell/i,
    cat: 'Cell',
    shortFn: 'Adaptive immune lymphocyte that transforms into a Plasma Cell factory firing Y-shaped IgG antibodies & memory cells.',
    fullFn: 'Matures in Red Bone Marrow. Clonal expansion produces both antibody-secreting Plasma Cells and long-lived Memory B-Cells that mount a 5× faster, stronger surge after vaccination.'
  },
  {
    match: /antibody|\bigg\b/i,
    cat: 'Cell',
    shortFn: 'Y-shaped defense protein that locks onto pathogen antigens to neutralize, clump, and tag them for destruction.',
    fullFn: 'Variable Fab tips bind specific pathogen epitopes while the Fc stem signals macrophages (opsonization) and activates the complement cascade.'
  },
  {
    match: /pathogen|bacterium|bacteria|antigen/i,
    cat: 'Cell',
    shortFn: 'Foreign invading microbe displaying surface antigens that trigger innate macrophage attack and adaptive immunity.',
    fullFn: 'Pathogen-Associated Molecular Patterns (PAMPs) alert Toll-like receptors on macrophages, initiating inflammation, phagocytosis, and targeted antibody defense.'
  },
  {
    match: /thymus/i,
    cat: 'Organ',
    shortFn: 'Upper-chest lymphoid school where immature T-cells learn to recognize pathogens without attacking self tissues.',
    fullFn: 'Most active in childhood and shrinks (involutes) with age. Performs positive and negative selection so self-reactive T-cells are deleted before entering circulation.'
  },
  {
    match: /spleen/i,
    cat: 'Organ',
    shortFn: 'Upper-left abdominal blood filter that recycles old RBCs (red pulp) and fights encapsulated bacteria (white pulp).',
    fullFn: 'Stores platelets and mounts rapid immune responses against blood-borne encapsulated pathogens (S. pneumoniae, N. meningitidis, H. influenzae). Asplenic patients require lifelong vaccines.'
  },
  {
    match: /bone marrow|marrow/i,
    cat: 'Tissue Layer',
    shortFn: 'Spongy blood-cell factory inside bones generating all RBCs, platelets, macrophages, and B-cells from stem cells.',
    fullFn: 'Hematopoietic stem cells in red marrow (pelvis, sternum, vertebrae, proximal humerus/femur) produce ~200 billion RBCs and ~10 billion white blood cells daily.'
  },
  {
    match: /lymph node|lymphatic|peyer/i,
    cat: 'Organ',
    shortFn: 'Bean-shaped immune checkpoint filtering lymph fluid to trap pathogens and coordinate T-cell/B-cell activation.',
    fullFn: 'Swollen tender lymph nodes (lymphadenopathy) indicate active lymphocyte proliferation fighting nearby infection; hard painless nodes warrant evaluation for malignancy.'
  },

  // === RESPIRATORY & CELLULAR CHEMISTRY (ALVEOLUS + MUSCLE ATP) ===
  {
    match: /type i pneumocyte|alveol/i,
    cat: 'Cell',
    shortFn: 'Paper-thin gas-exchange air sac cell (~0.5 µm membrane) letting inhaled O₂ diffuse into blood and CO₂ exit.',
    fullFn: 'Type I pneumocytes cover ~95% of the alveolar surface for rapid Fick-law passive diffusion. Millions of alveoli provide ~70 m² of gas-exchange surface area (the size of a tennis court).'
  },
  {
    match: /type ii|surfactant/i,
    cat: 'Cell',
    shortFn: 'Cuboidal alveolar cell secreting soapy surfactant to lower surface tension and keep alveoli from collapsing.',
    fullFn: 'Also acts as the stem cell that regenerates damaged Type I pneumocytes. Deficiency of surfactant in premature newborns (<32 weeks) causes Neonatal Respiratory Distress Syndrome (NRDS).'
  },
  {
    match: /\bo2\b|o₂|oxygen molecule/i,
    cat: 'Cell',
    shortFn: 'Oxygen diffusing down its partial-pressure gradient from alveolar air into capillary hemoglobin for cellular ATP.',
    fullFn: 'Moves from high alveolar PO₂ (~104 mmHg) into low venous capillary PO₂ (~40 mmHg) in <0.25 seconds, binding heme iron inside red blood cells.'
  },
  {
    match: /\bco2\b|co₂|carbon dioxide/i,
    cat: 'Cell',
    shortFn: 'Metabolic waste gas diffusing out of venous blood into the alveolus to be exhaled and regulate blood pH.',
    fullFn: 'Mostly carried in blood as bicarbonate (HCO₃⁻) via carbonic anhydrase. Rapid CO₂ exhalation prevents respiratory acidosis.'
  },
  {
    match: /motor neuron|axon terminal|neuromuscular|\bach\b|acetylcholine/i,
    cat: 'Nerve & Brain',
    shortFn: 'Nerve ending releasing Acetylcholine (ACh) across the synapse to command skeletal muscle fibers to contract.',
    fullFn: 'Action potentials trigger Ca²⁺-dependent ACh vesicle release onto nicotinic receptors on the muscle sarcolemma. Autoantibodies against these receptors cause Myasthenia Gravis.'
  },
  {
    match: /myosin|thick filament|cross-bridge/i,
    cat: 'Cell',
    shortFn: 'Motor protein heads that hydrolyze ATP to pull actin filaments inward, shortening the muscle sarcomere.',
    fullFn: 'ATP binding detaches the myosin head, ATP hydrolysis cocks it back, and Pi/ADP release drives the sliding-filament power stroke. Lack of ATP after death locks cross-bridges (rigor mortis).'
  },
  {
    match: /actin|thin filament|troponin|tropomyosin/i,
    cat: 'Cell',
    shortFn: 'Thin protein tracks pulled toward the sarcomere center once Ca²⁺ unlocks troponin-tropomyosin binding sites.',
    fullFn: 'Anchored at the Z-discs. At rest, tropomyosin covers myosin binding sites; Ca²⁺ binding to Troponin C shifts tropomyosin aside to initiate contraction.'
  },
  {
    match: /sarcoplasmic|ca2\+|ca²\+|calcium|\batp\b/i,
    cat: 'Cell',
    shortFn: 'Calcium (Ca²⁺) unlocks contraction while ATP supplies the chemical energy powering myosin cross-bridge cycling.',
    fullFn: 'Action potentials travel down T-tubules to open ryanodine receptors on the Sarcoplasmic Reticulum, flooding the sarcomere with Ca²⁺; SERCA pumps use ATP to relax the muscle.'
  },
  {
    match: /lung|bronch|trachea|larynx|diaphragm/i,
    cat: 'Organ',
    shortFn: 'Airway & breathing organ conducting filtered air into the lungs and driving ventilation via pressure gradients.',
    fullFn: 'Diaphragm contraction (phrenic nerve C3–C5) drops intrathoracic pressure to draw air through the larynx, C-ring cartilage trachea, and branching bronchi into alveoli.'
  },

  // === DIGESTIVE, LIVER & RENAL ===
  {
    match: /mouth|salivary|tongue|palate|teeth|tooth/i,
    cat: 'Organ',
    shortFn: 'Starts mechanical chewing and enzymatic starch digestion (Salivary Amylase) while shaping food into a swallowable bolus.',
    fullFn: 'Parotid, submandibular, and sublingual glands secrete ~1.5 L/day of amylase- and lysozyme-rich saliva (pH ~6.8) to lubricate food and protect enamel.'
  },
  {
    match: /esophagus/i,
    cat: 'Organ',
    shortFn: 'Muscular food tube propelling swallowed food downward into the stomach via rhythmic peristalsis waves.',
    fullFn: 'Guarded by the Lower Esophageal Sphincter (LES) to prevent stomach acid reflux (GERD). Upper third is voluntary skeletal muscle; lower two-thirds is involuntary smooth muscle.'
  },
  {
    match: /stomach|gastric/i,
    cat: 'Organ',
    shortFn: 'Acidic muscular mixer (pH 1.5–2.0 HCl + Pepsin) that sterilizes food and breaks proteins into peptides.',
    fullFn: 'Parietal cells secrete HCl & Intrinsic Factor (essential for Vitamin B12 absorption); Chief cells secrete Pepsinogen; thick bicarbonate mucus shields the wall from self-digestion.'
  },
  {
    match: /liver|hepat/i,
    cat: 'Organ',
    shortFn: 'Metabolic powerhouse that makes bile, filters nutrient-rich portal blood, detoxifies drugs, and stores glycogen.',
    fullFn: 'Performs >500 vital functions: produces albumin & clotting factors, converts toxic ammonia to urea, regulates blood glucose, and synthesizes bile salts for fat emulsification.'
  },
  {
    match: /gallbladder|bile duct/i,
    cat: 'Organ',
    shortFn: 'Pear-shaped sac under the liver storing and concentrating green bile, released on fatty meals to emulsify fats.',
    fullFn: 'Fat in the duodenum triggers CCK hormone, contracting the gallbladder to squirt bile down the common bile duct. Gallstones blocking the duct cause biliary colic or acute cholecystitis.'
  },
  {
    match: /pancreas|duodenum/i,
    cat: 'Organ',
    shortFn: 'Dual gland neutralizing stomach acid with bicarbonate (pH 8.0) and releasing enzymes (amylase, lipase, trypsin) + insulin.',
    fullFn: 'Exocrine acinar cells secrete digestive enzymes into the duodenum; endocrine islets regulate blood glucose. Premature enzyme activation inside the gland causes acute pancreatitis.'
  },
  {
    match: /small intestine|villus|villi|microvilli|enterocyte|lacteal/i,
    cat: 'Organ',
    shortFn: 'Primary nutrient absorption highway (~6 m long) lined with finger-like villi absorbing sugars, amino acids, and fats.',
    fullFn: 'Villi and brush-border microvilli expand absorptive surface area >600×. Sugars and amino acids enter portal capillaries; dietary fats enter central lymphatic lacteals.'
  },
  {
    match: /large intestine|colon|rectum|appendix/i,
    cat: 'Organ',
    shortFn: 'Reabsorbs water and electrolytes, hosts Vitamin K-producing gut microbiome, and compacts indigestible waste.',
    fullFn: 'Absorbs ~1.5 L/day of fluid to form solid stool. Commensal bacteria ferment fiber into short-chain fatty acids (butyrate) that nourish colonocytes.'
  },
  {
    match: /kidney|nephron|glomerul|ureter|bladder/i,
    cat: 'Organ',
    shortFn: 'Blood-filtering urinary organ (~180 L/day filtrate) regulating water, electrolytes, blood pressure, pH, and waste.',
    fullFn: 'Each kidney holds ~1 million nephrons that filter plasma at the glomerulus, reabsorb 99% of water/glucose/salts along tubules, secrete EPO for RBC production, and drain urine via ureters to the bladder.'
  },

  // === REPRODUCTIVE, EMBRYOLOGY & SPERMATOGENESIS ===
  {
    match: /ovary|follicle|oocyte|\begg\b/i,
    cat: 'Repro & Embryo',
    shortFn: 'Female gonad that matures eggs (oocytes) and secretes Estrogen & Progesterone; releases one egg at ovulation.',
    fullFn: 'An LH surge at Day 14 triggers ovulation of a secondary oocyte into the Fallopian tube fimbriae. The ruptured follicle becomes the Corpus Luteum, secreting progesterone to maintain early pregnancy.'
  },
  {
    match: /fimbria|fallopian|ampulla|isthmus/i,
    cat: 'Repro & Embryo',
    shortFn: 'Ciliated tube sweeping up the ovulated egg; its wide Ampulla is the exact anatomical site of fertilization.',
    fullFn: 'Rhythmic cilia and smooth muscle guide the dividing embryo (Day 1–4) from the Ampulla medially into the uterine cavity. Scarring here risks life-threatening ectopic pregnancy.'
  },
  {
    match: /uterus|endometrium|myometrium|cervix/i,
    cat: 'Repro & Embryo',
    shortFn: 'Muscular womb whose vascular Endometrium nourishes the implanted blastocyst (Day 6–9) through 40 weeks of gestation.',
    fullFn: 'Cervix acts as the lower muscular gateway; thick smooth-muscle Myometrium drives labor contractions; spiral arteries in the Endometrium supply maternal nutrients to the developing placenta.'
  },
  {
    match: /zygote|cleavage|2-cell|4-cell|8-cell|morula|blastocyst|implantation|trophoblast/i,
    cat: 'Repro & Embryo',
    shortFn: 'Early dividing human embryo (Day 0–9) transforming from a 1-cell zygote into a hatching blastocyst that implants.',
    fullFn: 'Day 0: Fertilization in Ampulla → Day 1–3: Cleavage (2→4→8 cells) → Day 4: 16-cell Morula → Day 5–6: Blastocyst hatches from Zona Pellucida → Day 7–9: Trophoblast invades endometrium & secretes β-hCG (positive pregnancy test!).'
  },
  {
    match: /fetus|baby|embryo|amniotic|placenta|umbilical/i,
    cat: 'Repro & Embryo',
    shortFn: 'Developing baby nourished via the Placenta & 3-vessel Umbilical Cord (2 Arteries + 1 Vein) inside cushioned amniotic fluid.',
    fullFn: 'Mnemonic "AVA": 2 Umbilical Arteries carry fetal waste to the placenta, while 1 Umbilical Vein delivers oxygen- and nutrient-rich blood back to the fetus. Baby flips head-down (cephalic) around Weeks 32–36.'
  },
  {
    match: /testis|testicle|seminiferous/i,
    cat: 'Repro & Embryo',
    shortFn: 'Male gonad packed with coiled seminiferous tubules producing ~100 million sperm daily + testosterone.',
    fullFn: 'Housed in the scrotum (~2–3°C cooler than core body temperature) for optimal spermatogenesis. Sperm mature inside the tubules for ~64 days before moving to the epididymis.'
  },
  {
    match: /epididymis|vas deferens/i,
    cat: 'Repro & Embryo',
    shortFn: 'Coiled storage & maturation duct behind the testis where newly made sperm gain swimming motility.',
    fullFn: 'Sperm spend ~10–14 days maturing in the epididymis before being propelled through the muscular vas deferens during ejaculation.'
  },
  {
    match: /sertoli/i,
    cat: 'Cell',
    shortFn: 'FSH-stimulated "Nurse Cell" wrapping developing sperm to nourish them and form the Blood-Testis Barrier.',
    fullFn: 'Tight junctions between Sertoli cells shield haploid sperm from immune attack, secrete Androgen-Binding Protein (ABP) & Inhibin B, and phagocytose residual cytoplasm.'
  },
  {
    match: /leydig/i,
    cat: 'Cell',
    shortFn: 'LH-stimulated interstitial cell sitting outside seminiferous tubules that synthesizes Testosterone.',
    fullFn: 'High local testosterone diffuses into adjacent seminiferous tubules to drive meiosis and sperm maturation, plus systemic male secondary sexual development.'
  },
  {
    match: /spermatogoni|spermatocyte|spermatid|sperm|spermatozo|meiosis/i,
    cat: 'Cell',
    shortFn: 'Male germ-cell lineage undergoing Meiosis I & II (1 diploid 2n cell → 4 haploid 1n swimming sperm).',
    fullFn: 'Spermatogonium (2n) → Primary Spermatocyte (2n, crossing-over) → Meiosis I → Secondary Spermatocytes (1n) → Meiosis II → 4 Round Spermatids → Spermiogenesis adds acrosome cap, mitochondrial midpiece & flagellum tail.'
  },

  // === NERVOUS SYSTEM, EYE, EAR & ENT ===
  {
    match: /frontal lobe/i,
    cat: 'Nerve & Brain',
    shortFn: 'Executive planning, personality, voluntary movement (motor cortex), and speech production (Broca’s area).',
    fullFn: 'Anterior cerebral cortex controlling decision-making, impulse control, primary motor output (precentral gyrus), and expressive language in the dominant (usually left) hemisphere.'
  },
  {
    match: /parietal lobe/i,
    cat: 'Nerve & Brain',
    shortFn: 'Processes touch, pain, temperature, body position (proprioception), and spatial awareness.',
    fullFn: 'Contains the primary somatosensory cortex (postcentral gyrus). Non-dominant (right) parietal stroke causes contralateral hemispatial neglect.'
  },
  {
    match: /temporal lobe/i,
    cat: 'Nerve & Brain',
    shortFn: 'Auditory hearing center, language comprehension (Wernicke’s area), and long-term memory (hippocampus).',
    fullFn: 'Damage to Wernicke’s area causes fluent but nonsensical speech with impaired comprehension (receptive aphasia).'
  },
  {
    match: /occipital lobe/i,
    cat: 'Nerve & Brain',
    shortFn: 'Primary visual processing cortex interpreting color, motion, edges, and shapes from both retinas.',
    fullFn: 'Supplied by the Posterior Cerebral Artery (PCA). PCA stroke produces contralateral homonymous hemianopia with macular sparing.'
  },
  {
    match: /cerebellum/i,
    cat: 'Nerve & Brain',
    shortFn: 'Coordination & balance computer fine-tuning posture, smooth movement, and rapid motor learning.',
    fullFn: 'Controls ipsilateral limb coordination! Cerebellar lesions cause DANISH signs: Dysdiadochokinesia, Ataxia, Nystagmus, Intention tremor, Slurred speech, Hypotonia.'
  },
  {
    match: /brainstem|\bpons\b|medulla oblongata|midbrain/i,
    cat: 'Nerve & Brain',
    shortFn: 'Vital survival stalk governing automatic breathing, heart rate, blood pressure, consciousness, and cranial nerves III–XII.',
    fullFn: 'Connects brain to spinal cord. Even small brainstem strokes or herniation rapidly threaten respiration and airway reflexes.'
  },
  {
    match: /limbic|hippocampus|amygdala|thalamus/i,
    cat: 'Nerve & Brain',
    shortFn: 'Deep emotional, sensory-relay, and memory circuit (Thalamus relays signals; Hippocampus stores memory; Amygdala processes fear).',
    fullFn: 'Thalamus routes almost all sensory input (except smell) to the cortex; bilateral hippocampal degeneration is an early hallmark of Alzheimer’s disease.'
  },
  {
    match: /circle of willis/i,
    cat: 'Vessel & Blood',
    shortFn: 'Protective arterial ring at the base of the brain providing collateral backup blood flow if one vessel narrows.',
    fullFn: 'Links Internal Carotid and Vertebrobasilar circulations. Common site of saccular "berry" aneurysms whose rupture causes thunderclap subarachnoid hemorrhage.'
  },
  {
    match: /spinal cord|nerve|sciatic|brachial plexus|myelin|neuron/i,
    cat: 'Nerve & Brain',
    shortFn: 'High-speed bioelectrical cable carrying motor commands out to muscles and sensory/pain signals back to the brain.',
    fullFn: 'Myelin sheaths insulate axons for rapid saltatory conduction (~100 m/s). Spinal reflexes (like the knee-jerk reflex) loop directly in the spinal cord for split-second protection.'
  },
  {
    match: /superior rectus|inferior rectus|medial rectus|lateral rectus|superior oblique|inferior oblique|trochlea|annulus of zinn|ptosis/i,
    cat: 'Muscle & Tendon',
    shortFn: 'Extraocular eye muscle (LR6 SO4, rest CN III) steering the eyeball precisely across all 6 cardinal directions of gaze.',
    fullFn: 'Mnemonic "LR6 SO4, rest 3": Lateral Rectus = CN VI (Abduction), Superior Oblique via Trochlea pulley = CN IV (Depression in Adduction), SR/IR/MR/IO + Levator Palpebrae = CN III. CN III palsy causes a classic "Down & Out" eye with ptosis and dilated pupil!'
  },
  {
    match: /plantar fascia|windlass/i,
    cat: 'Muscle & Tendon',
    shortFn: 'Tough plantar aponeurosis connecting heel to toes; tightens on toe extension (Windlass Mechanism) to lock & lift the foot arch!',
    fullFn: 'During Push-Off and Toe-Off, dorsiflexion of the metatarsophalangeal joints winds the plantar fascia around the metatarsal heads like a winch, converting the flexible foot into a rigid propulsion lever. Micro-tears at the heel origin cause Plantar Fasciitis.'
  },
  {
    match: /cornea|iris|pupil|lens|retina|optic nerve|sclera|vitreous/i,
    cat: 'Organ',
    shortFn: 'Optical eye component focusing light (Cornea/Lens), tuning brightness (Iris/Pupil), or converting light to nerve signals (Retina).',
    fullFn: 'Light passes Cornea → Aqueous Humor → Pupil (Iris) → Crystalline Lens → Vitreous → Retina (rods & cones) → Optic Nerve (CN II) to the Occipital Lobe.'
  },
  {
    match: /\bear\b|pinna|tympanic|eardrum|ossicle|malleus|incus|stapes|cochlea|semicircular|eustachian/i,
    cat: 'Organ',
    shortFn: 'Hearing & balance organ amplifying sound waves via 3 tiny ossicles into cochlear hair-cell signals + equilibrium canals.',
    fullFn: 'Sound vibrates the Tympanic Membrane → Malleus, Incus, Stapes amplify force 20× onto the oval window → Cochlea converts frequencies into CN VIII nerve signals; Semicircular Canals sense head rotation.'
  },
  {
    match: /nose|nasal|turbinate|olfactory|sinus|epiglottis/i,
    cat: 'Organ',
    shortFn: 'Warms, humidifies, and filters inhaled air while detecting odor molecules via olfactory receptors (CN I).',
    fullFn: 'Turbinates swirl air to trap dust and warm it before reaching the lungs; the epiglottis flips shut over the larynx during swallowing to prevent choking/aspiration.'
  },

  // === SKELETAL & MUSCULAR ===
  {
    match: /skull|cranium|mandible|spine|vertebra|rib|sternum|pelvis|femur|tibia|fibula|humerus|radius|ulna|clavicle|scapula|patella|bone|joint|cartilage/i,
    cat: 'Bone & Joint',
    shortFn: 'Living mineralized structural scaffold protecting vital organs, anchoring muscles for movement, and storing calcium/marrow.',
    fullFn: 'Continuously remodeled by bone-building Osteoblasts and bone-resorbing Osteoclasts. Articular hyaline cartilage cushions joints for near-frictionless motion.'
  },
  {
    match: /biceps|triceps|quadriceps|hamstring|gastrocnemius|soleus|achilles|deltoid|muscle|tendon|ligament|lumbrical|thenar/i,
    cat: 'Muscle & Tendon',
    shortFn: 'Contractile skeletal tissue working in agonist-antagonist pairs across joints via tough collagen tendons.',
    fullFn: 'Muscles only pull (never push): e.g., Biceps flexes the elbow while Triceps relaxes (reciprocal inhibition). Tendons attach muscle to bone; ligaments stabilize bone to bone.'
  },

  // === SURGICAL CIRCUMCISION LAB ===
  {
    match: /glans|corona/i,
    cat: 'Surgical Layer',
    shortFn: 'Highly sensitive distal tip of the penis; carefully shielded throughout surgery to avoid any thermal or sharp injury.',
    fullFn: 'Spongy distal expansion of the corpus spongiosum bordered proximally by the coronal sulcus. Always verify the glans is fully retracted and protected before applying any clamp or incision.'
  },
  {
    match: /prepuce|foreskin|inner mucosa/i,
    cat: 'Surgical Layer',
    shortFn: 'Double-layered retractable fold of outer skin and inner mucosa covering the glans; excised cleanly in circumcision.',
    fullFn: 'Consists of outer stratified skin and delicate inner mucosal lining. Leaving an even ~5–8 mm inner mucosal cuff below the corona enables tension-free cosmetic closure.'
  },
  {
    match: /frenulum/i,
    cat: 'Surgical Layer',
    shortFn: 'Ventral elastic mucosal band tethering the underside of the glans; contains the frenular artery requiring careful hemostasis.',
    fullFn: 'Richly vascularized ventral landmark. Must be preserved or carefully cauterized/ligated with absorbable sutures to prevent post-operative bleeding.'
  },
  {
    match: /dorsal vein|dorsal nerve|neurovascular|shaft|buck|dartos/i,
    cat: 'Surgical Layer',
    shortFn: 'Penile shaft tissue planes & dorsal neurovascular bundle (targeted at 10 & 2 o’clock for Dorsal Penile Nerve Block).',
    fullFn: 'Superficial Dartos fascia carries subcutaneous vessels; deep Buck’s fascia shields the dorsal nerves and vessels. Local anesthesia (plain lidocaine/bupivacaine — NEVER epinephrine!) blocks sensation cleanly.'
  },
  {
    match: /scalpel|kocher|clamp|forceps|suture|vicryl|stitch|needle|cautery/i,
    cat: 'Surgical Layer',
    shortFn: 'Sterile surgical instrument or absorbable suture performing traction, hemostasis, precision incision, or wound closure.',
    fullFn: '4-0/5-0 Vicryl Rapide absorbable sutures dissolve naturally in 10–14 days without stitch removal. Always confirm meticulous bipolar hemostasis before re-approximating skin to mucosal cuff.'
  },
  {
    match: /prostate/i,
    cat: 'Organ',
    shortFn: 'Walnut-sized gland below the bladder secreting alkaline fluid that nourishes and protects sperm.',
    fullFn: 'Surrounds the prostatic urethra. Benign Prostatic Hyperplasia (BPH) compresses the urethra in older men causing hesitancy, weak stream, and nocturia.'
  },
];

/**
 * Cleanly extracts a short readable anatomical title from verbose legacy labels
 * (e.g. "Nail Matrix (Stem-Cell Growth Root — Damage Here...)" -> "Nail Matrix")
 */
export function cleanStructureTitle(rawLabel = '') {
  const s = String(rawLabel || '').trim();
  if (!s) return 'Anatomical Structure';
  const parenIdx = s.indexOf('(');
  if (parenIdx > 2) {
    const base = s.slice(0, parenIdx).trim();
    if (base.length >= 3) return base;
  }
  const dashIdx = s.indexOf('—');
  if (dashIdx > 2) return s.slice(0, dashIdx).trim();
  return s;
}

/**
 * Resolves rich textbook metadata (title, category, 1-line hover function, full textbook note)
 * for ANY 3D mesh, tissue layer, cell, organ, or pin label across the entire app!
 */
export function lookupStructureInfo(rawLabel = '', explicitFn = null) {
  const raw = String(rawLabel || '').trim();
  const title = cleanStructureTitle(raw);

  // If the raw label already carried an inline parenthetical subtitle, preserve it as a helpful fallback clue
  let inlineHint = '';
  const mParen = raw.match(/\(([^)]{4,})\)/);
  if (mParen) inlineHint = mParen[1].trim();

  // Pass 1: Match against clean structure title first (prevents accidental matches in secondary notes)
  for (const entry of STRUCTURE_KB) {
    if (entry.match.test(title)) {
      const fullFn = explicitFn && explicitFn.length > 24 ? explicitFn : entry.fullFn;
      return { title, category: entry.cat, shortFn: entry.shortFn, fullFn };
    }
  }
  // Pass 2: Match against full raw label string
  for (const entry of STRUCTURE_KB) {
    if (entry.match.test(raw)) {
      const fullFn = explicitFn && explicitFn.length > 24 ? explicitFn : entry.fullFn;
      return { title, category: entry.cat, shortFn: entry.shortFn, fullFn };
    }
  }

  // Graceful clinical fallback if a niche CT submesh isn't in the top 180 entries
  const shortFn = explicitFn
    ? (explicitFn.length > 125 ? explicitFn.slice(0, 122).trim() + '…' : explicitFn)
    : (inlineHint || 'Anatomical 3D structure — click to inspect its clinical role & relationships.');
  const fullFn = explicitFn
    || (inlineHint ? `${title}: ${inlineHint}.` : `${title} — rotate 360° or zoom in to inspect anatomical relationships and surrounding tissue layers.`);

  return {
    title,
    category: 'Anatomy',
    shortFn,
    fullFn,
  };
}
