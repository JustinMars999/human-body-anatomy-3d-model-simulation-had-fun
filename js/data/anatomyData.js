export const LAYER_CONFIG = [
  {
    id: 'skin',
    name: 'Integumentary (Skin)',
    shortName: 'Skin',
    color: '#e8b89a',
    description: 'Outer translucent anatomical shell for spatial reference',
    defaultVisible: true,
    defaultOpacity: 0.22,
  },
  {
    id: 'muscular',
    name: 'Muscular System',
    shortName: 'Muscles',
    color: '#c94a4a',
    description: 'Major superficial skeletal muscles and diaphragm',
    defaultVisible: true,
    defaultOpacity: 0.72,
  },
  {
    id: 'circulatory',
    name: 'Cardiovascular System',
    shortName: 'Circulatory',
    color: '#e63946',
    description: 'Heart, major arteries (oxygenated), and veins (deoxygenated)',
    defaultVisible: true,
    defaultOpacity: 1.0,
  },
  {
    id: 'respiratory',
    name: 'Respiratory System',
    shortName: 'Respiratory',
    color: '#e08e99',
    description: 'Trachea, bronchi, and animated inflating lungs',
    defaultVisible: true,
    defaultOpacity: 0.92,
  },
  {
    id: 'digestive',
    name: 'Digestive System',
    shortName: 'Digestive',
    color: '#d98a54',
    description: 'Esophagus, liver, stomach, pancreas, and intestines',
    defaultVisible: true,
    defaultOpacity: 0.95,
  },
  {
    id: 'urinary',
    name: 'Urinary & Lymphatic',
    shortName: 'Urinary',
    color: '#9c5149',
    description: 'Kidneys, ureters, urinary bladder, and spleen',
    defaultVisible: true,
    defaultOpacity: 0.98,
  },
  {
    id: 'nervous',
    name: 'Nervous System',
    shortName: 'Nervous',
    color: '#f2cc60',
    description: 'Brain, cerebellum, brainstem, spinal cord, and major nerves',
    defaultVisible: true,
    defaultOpacity: 1.0,
  },
  {
    id: 'skeletal',
    name: 'Skeletal System',
    shortName: 'Skeleton',
    color: '#e9e2d0',
    description: 'Axial and appendicular skeleton: 206-bone framework',
    defaultVisible: true,
    defaultOpacity: 1.0,
  },
];

export const ANATOMY_STRUCTURES = {
  // === SKIN ===
  skin_shell: {
    id: 'skin_shell',
    name: 'Integumentary Shell (Skin)',
    latin: 'Cutis / Integumentum commune',
    layer: 'skin',
    system: 'Integumentary System',
    region: 'Whole Body',
    summary:
      'The largest organ of the human body, forming a protective barrier against pathogens, UV radiation, and fluid loss while regulating body temperature.',
    details: [
      'Three layers: Epidermis (outer epithelial), Dermis (collagen, vessels, nerves), and Hypodermis (subcutaneous fat).',
      'Contains sweat glands and dermal capillaries essential for thermoregulation.',
      'Synthesizes Vitamin D precursor upon UVB exposure.',
    ],
    clinical:
      'Peel this layer down using the Skin opacity slider or Hide button to inspect the muscles, organs, and bones underneath.',
    mnemonic: 'Epidermis layers (deep to superficial): "Come, Let\'s Get Sun Burned" — Corneum, Lucidum, Granulosum, Spinosum, Basale (top-down).',
    focusTarget: [0, 0.25, 0],
    cameraOffset: [0, 0.3, 3.8],
  },

  // === SKELETAL ===
  skull: {
    id: 'skull',
    name: 'Cranium & Mandible (Skull)',
    latin: 'Cranium et Mandibula',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Head (Axial)',
    summary:
      'Rigid bony enclosure made of 22 bones (8 cranial + 14 facial) that protects the brain and supports the facial structures and jaw.',
    details: [
      'Cranial bones (frontal, parietal, temporal, occipital, sphenoid, ethmoid) fuse via fibrous joints called sutures.',
      'The mandible is the only freely movable bone of the skull, articulating at the temporomandibular joint (TMJ).',
      'Foramen magnum at the base allows the brainstem to continue as the spinal cord.',
    ],
    clinical:
      'Fractures at the pterion (side of temple) can rupture the middle meningeal artery, causing an epidural hematoma.',
    mnemonic: '8 Cranial Bones: "OLD PEOPLE FROM TEXAS EAT SPIDERS" — Occipital, Parietal (2), Frontal, Temporal (2), Ethmoid, Sphenoid.',
    focusTarget: [0, 1.56, 0.04],
    cameraOffset: [0.35, 1.65, 1.15],
  },
  spine: {
    id: 'spine',
    name: 'Vertebral Column (Spine)',
    latin: 'Columna vertebralis',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Trunk (Axial)',
    summary:
      'Flexible central bony axis of 33 vertebrae (24 articulating + sacrum + coccyx) that supports body weight and encases the spinal cord.',
    details: [
      'Divided into 7 Cervical (C1–C7), 12 Thoracic (T1–T12), 5 Lumbar (L1–L5), 5 fused Sacral, and 4 fused Coccygeal vertebrae.',
      'Intervertebral discs act as fibrocartilaginous shock absorbers between vertebral bodies.',
      'Displays S-shaped curvatures (cervical & lumbar lordosis; thoracic & sacral kyphosis) for upright balance.',
    ],
    clinical:
      'Lumbar puncture (spinal tap) is safely performed at L3/L4 or L4/L5 because the adult spinal cord ends around L1–L2.',
    mnemonic: 'Meal times for vertebra counts: Breakfast at 7 (Cervical), Lunch at 12 (Thoracic), Dinner at 5 (Lumbar).',
    focusTarget: [0, 0.65, -0.1],
    cameraOffset: [1.1, 0.75, -1.2],
  },
  ribcage: {
    id: 'ribcage',
    name: 'Thoracic Cage (Ribs & Sternum)',
    latin: 'Cavea thoracis',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Thorax (Axial)',
    summary:
      'Protective osteocartilaginous cage formed by 12 pairs of ribs, costal cartilages, and the sternum shielding the heart and lungs.',
    details: [
      'True ribs (1–7) attach directly to the sternum via their own costal cartilage.',
      'False ribs (8–10) connect indirectly via rib 7 cartilage; Floating ribs (11–12) have no anterior attachment.',
      'Sternum has 3 parts: Manubrium, Body, and Xiphoid process.',
    ],
    clinical:
      'The sternal angle (Angle of Louis) marks the 2nd rib — the standard landmark for counting ribs during chest exams.',
    mnemonic: '1–7 True, 8–10 False, 11–12 Floating ("7 True Friends, 3 False, 2 Floating away").',
    focusTarget: [0, 0.95, 0.1],
    cameraOffset: [0.45, 1.0, 1.45],
  },
  clavicle: {
    id: 'clavicle',
    name: 'Clavicle & Scapula (Shoulder Girdle)',
    latin: 'Clavicula et Scapula',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Upper Limb (Appendicular)',
    summary:
      'Connects the upper limb to the axial skeleton, acting as a strut (clavicle) and muscle-anchor platform (scapula) for wide shoulder mobility.',
    details: [
      'The clavicle is an S-shaped long bone and the first bone to begin ossification in utero.',
      'The scapula features the glenoid cavity, which forms the ball-and-socket glenohumeral (shoulder) joint.',
    ],
    clinical:
      'The clavicle is the most frequently fractured bone in the body, usually at the junction of its middle and lateral thirds.',
    mnemonic: 'Clavicle is the "Collarbone strut" — keeps your shoulder out to the side so your arm can swing freely.',
    focusTarget: [0.22, 1.24, 0.05],
    cameraOffset: [0.5, 1.32, 1.1],
  },
  humerus: {
    id: 'humerus',
    name: 'Humerus (Upper Arm Bone)',
    latin: 'Humerus',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Upper Limb',
    summary:
      'Longest bone of the upper limb, articulating proximally with the scapula (shoulder) and distally with the radius and ulna (elbow).',
    details: [
      'Proximal head fits into the glenoid cavity; deltoid tuberosity on the lateral shaft anchors the deltoid muscle.',
      'Distal trochlea articulates with the ulna; capitulum articulates with the radius.',
      'Radial nerve runs directly along the radial (spiral) groove on the posterior shaft.',
    ],
    clinical:
      'Mid-shaft humerus fracture can injure the radial nerve, causing "wrist drop" (inability to extend wrist/fingers).',
    mnemonic: 'ARM nerves at Humerus: Axillary (surgical neck), Radial (midshaft groove), Median/Ulnar (distal).',
    focusTarget: [0.44, 0.88, 0],
    cameraOffset: [1.15, 0.92, 1.15],
  },
  forearm_bones: {
    id: 'forearm_bones',
    name: 'Radius & Ulna (Forearm Bones)',
    latin: 'Radius et Ulna',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Upper Limb',
    summary:
      'Paired parallel forearm bones allowing both elbow hinge motion (ulna) and forearm pronation/supination rotation (radius).',
    details: [
      'In anatomical position, the Radius is lateral (thumb side) and the Ulna is medial (pinky side).',
      'The olecranon of the ulna forms the bony point of the elbow; the biceps tendon inserts onto the radial tuberosity.',
    ],
    clinical:
      'Colles\' fracture is a common distal radius fracture from falling onto an outstretched hand (FOOSH).',
    mnemonic: '"Radius is Radical (thumbs up!)" — Radius is always on the thumb side; Ulna is on the pinky side.',
    focusTarget: [0.48, 0.42, 0.03],
    cameraOffset: [1.15, 0.45, 1.1],
  },
  pelvis: {
    id: 'pelvis',
    name: 'Pelvic Girdle (Hip Bones & Sacrum)',
    latin: 'Cingulum pelvicum',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Pelvis (Appendicular)',
    summary:
      'Sturdy basin-shaped ring transmitting upper body weight to the lower limbs and protecting the bladder and reproductive organs.',
    details: [
      'Each hip bone (os coxae) fuses three bones at the acetabulum (hip socket): Ilium, Ischium, and Pubis.',
      'Anteriorly joined at the fibrocartilaginous pubic symphysis; posteriorly anchored to the sacrum.',
    ],
    clinical:
      'The iliac crest sits at the level of L4 vertebra — an essential surface landmark for clinical procedures.',
    mnemonic: 'Pelvis parts: Ilium (wings you put hands on), Ischium (bones you "sit" on), Pubis (front bridge).',
    focusTarget: [0, 0.24, 0.02],
    cameraOffset: [0.4, 0.3, 1.4],
  },
  femur: {
    id: 'femur',
    name: 'Femur (Thigh Bone)',
    latin: 'Femur',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Lower Limb',
    summary:
      'The longest, heaviest, and strongest bone in the human body, supporting upright standing, walking, and running forces.',
    details: [
      'Spherical femoral head fits deeply into the acetabulum; greater and lesser trochanters anchor powerful hip muscles.',
      'Shaft angles slightly medially toward the knee so the knees stay centered under the body\'s center of gravity.',
    ],
    clinical:
      'Femoral neck fractures in elderly patients can disrupt blood supply to the femoral head (avascular necrosis).',
    mnemonic: 'Femur = "First in length, First in strength" — roughly one-quarter of your total body height.',
    focusTarget: [0.16, -0.28, 0.02],
    cameraOffset: [0.9, -0.2, 1.5],
  },
  tibia_fibula: {
    id: 'tibia_fibula',
    name: 'Tibia, Fibula & Patella (Lower Leg)',
    latin: 'Tibia, Fibula et Patella',
    layer: 'skeletal',
    system: 'Skeletal System',
    region: 'Lower Limb',
    summary:
      'Weight-bearing medial shinbone (tibia), slender lateral stabilizing strut (fibula), and protective sesamoid kneecap (patella).',
    details: [
      'Tibia bears ~85–90% of lower-leg axial load and forms the medial malleolus (inner ankle bump).',
      'Fibula does not participate in the knee joint, but stabilizes the ankle laterally (lateral malleolus).',
      'Patella increases the mechanical leverage of the quadriceps femoris during knee extension.',
    ],
    clinical:
      'Common fibular (peroneal) nerve wraps around the fibular neck — injury here causes "foot drop".',
    mnemonic: '"Tibia is Thick (medial)" and "Fibula is Fine/thin (lateral)".',
    focusTarget: [0.16, -0.92, 0.02],
    cameraOffset: [0.85, -0.88, 1.5],
  },

  // === MUSCULAR ===
  pectoralis_major: {
    id: 'pectoralis_major',
    name: 'Pectoralis Major',
    latin: 'Musculus pectoralis major',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Anterior Thorax',
    summary:
      'Large fan-shaped chest muscle that adducts, medially rotates, and flexes the shoulder joint (pushing and hugging motions).',
    details: [
      'Origin: Clavicle (clavicular head), sternum, and costal cartilages 1–6 (sternocostal head).',
      'Insertion: Lateral lip of the intertubercular sulcus of the humerus.',
      'Innervation: Medial and lateral pectoral nerves.',
    ],
    clinical:
      'Forms the anterior wall of the axilla (armpit); tested clinically by pushing palms together in front of the chest.',
    mnemonic: 'Pecs = "Push & Hug" (Flexion + Adduction + Medial rotation of the humerus).',
    focusTarget: [0.14, 1.06, 0.16],
    cameraOffset: [0.4, 1.12, 1.25],
  },
  deltoid: {
    id: 'deltoid',
    name: 'Deltoid Muscle',
    latin: 'Musculus deltoideus',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Shoulder',
    summary:
      'Triangular multipennate muscle capping the shoulder; prime abductor of the arm beyond the first 15°.',
    details: [
      'Three fiber groups: Anterior (flexes), Middle (abducts), Posterior (extends the shoulder).',
      'Origin: Lateral clavicle, acromion, and spine of scapula. Insertion: Deltoid tuberosity of humerus.',
      'Innervation: Axillary nerve (C5–C6).',
    ],
    clinical:
      'Standard site for intramuscular (IM) vaccinations — injected into the thick central belly to avoid the axillary nerve.',
    mnemonic: 'Delta (Δ) = Triangle; Deltoid caps the shoulder like an inverted triangle.',
    focusTarget: [0.38, 1.14, 0.04],
    cameraOffset: [1.0, 1.2, 1.1],
  },
  biceps_brachii: {
    id: 'biceps_brachii',
    name: 'Biceps Brachii',
    latin: 'Musculus biceps brachii',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Anterior Arm',
    summary:
      'Two-headed anterior arm muscle that is the most powerful supinator of the forearm and a key flexor of the elbow.',
    details: [
      'Long head originates from supraglenoid tubercle; short head from coracoid process of scapula.',
      'Insertion: Radial tuberosity (so it rotates the radius to turn the palm upward).',
      'Innervation: Musculocutaneous nerve (C5–C6).',
    ],
    clinical:
      'Try the Muscle & Bone Lab tab to watch the Biceps shorten and bulge as an agonist while the Triceps relaxes!',
    mnemonic: '"Biceps turns the corkscrew and pulls the cork" — Supinates forearm AND flexes elbow.',
    focusTarget: [0.43, 0.86, 0.08],
    cameraOffset: [1.05, 0.9, 1.05],
  },
  triceps_brachii: {
    id: 'triceps_brachii',
    name: 'Triceps Brachii',
    latin: 'Musculus triceps brachii',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Posterior Arm',
    summary:
      'Three-headed posterior arm muscle acting as the primary extensor of the elbow joint and antagonist to the biceps.',
    details: [
      'Three heads: Long head (infraglenoid tubercle of scapula), Lateral and Medial heads (posterior humerus).',
      'Insertion: Olecranon process of the ulna.',
      'Innervation: Radial nerve (C6–C8).',
    ],
    clinical:
      'Tested by the triceps tendon reflex (tapping just above the olecranon), assessing C7 nerve root integrity.',
    mnemonic: 'Tri = 3 heads; ALL posterior arm/forearm extensors are innervated by the Radial nerve.',
    focusTarget: [0.44, 0.86, -0.07],
    cameraOffset: [1.05, 0.9, -1.05],
  },
  rectus_abdominis: {
    id: 'rectus_abdominis',
    name: 'Rectus Abdominis & Obliques',
    latin: 'Musculus rectus abdominis',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Anterior Abdomen',
    summary:
      'Paired strap-like abdominal muscles divided by tendinous intersections ("six-pack") that flex the trunk and compress abdominal organs.',
    details: [
      'Origin: Pubic symphysis and pubic crest; Insertion: Xiphoid process and costal cartilages 5–7.',
      'Separated centrally by the fibrous linea alba; flanked laterally by External & Internal Obliques and Transversus abdominis.',
    ],
    clinical:
      'Involuntary guarding (board-like rigidity) of abdominal muscles is a classic sign of peritonitis.',
    mnemonic: 'Abdominal wall layers (outside-in): "TIED" reversed — External oblique, Internal oblique, Transversus abdominis.',
    focusTarget: [0, 0.56, 0.16],
    cameraOffset: [0.35, 0.62, 1.25],
  },
  diaphragm: {
    id: 'diaphragm',
    name: 'Thoracic Diaphragm',
    latin: 'Diaphragma',
    layer: 'muscular',
    system: 'Muscular / Respiratory',
    region: 'Thoracoabdominal Boundary',
    summary:
      'Dome-shaped skeletal muscle separating the thoracic and abdominal cavities — the primary motor of breathing (responsible for ~75% of quiet inspiration).',
    details: [
      'When it contracts, the dome flattens downward, expanding chest volume and dropping intrathoracic pressure so air rushes into the lungs.',
      'Innervation: Phrenic nerve (C3, C4, C5).',
      'Three major openings at T8 (Vena cava), T10 (Esophagus), and T12 (Aorta).',
    ],
    clinical:
      'Diaphragm irritation can cause referred pain to the shoulder tip because both share C3–C5 nerve roots.',
    mnemonic: '"C3, 4, 5 keeps the diaphragm alive!" and openings: "I Ate (8) Ten (10) Eggs At Twelve (12)" — IVC (T8), Esophagus (T10), Aorta (T12).',
    focusTarget: [0, 0.78, 0.04],
    cameraOffset: [0.35, 0.82, 1.2],
  },
  quadriceps: {
    id: 'quadriceps',
    name: 'Quadriceps Femoris',
    latin: 'Musculus quadriceps femoris',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Anterior Thigh',
    summary:
      'Massive four-muscle group on the front of the thigh that powerfully extends the knee (kicking, standing up, climbing stairs).',
    details: [
      'Four muscles: Rectus femoris (also flexes hip), Vastus lateralis, Vastus medialis, and Vastus intermedius.',
      'Converges on the quadriceps tendon → Patella → Patellar ligament → Tibial tuberosity.',
      'Innervation: Femoral nerve (L2–L4).',
    ],
    clinical:
      'Patellar tendon (knee-jerk) reflex tests the Femoral nerve and L3–L4 spinal cord segments.',
    mnemonic: 'Quad = 4 heads (1 Rectus + 3 Vasti); All front-thigh muscles = Femoral nerve.',
    focusTarget: [0.16, -0.24, 0.1],
    cameraOffset: [0.75, -0.18, 1.35],
  },
  hamstrings: {
    id: 'hamstrings',
    name: 'Hamstrings & Gluteus Maximus',
    latin: 'Musculi ischiocrurales',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Posterior Thigh & Gluteal',
    summary:
      'Posterior thigh muscles (biceps femoris, semitendinosus, semimembranosus) that flex the knee and extend the hip during walking and sprinting.',
    details: [
      'Origin: Ischial tuberosity ("sitting bone"); Innervation: Sciatic nerve (tibial & common fibular divisions).',
      'Gluteus maximus is the largest, heaviest muscle in the body, powering hip extension when rising from sitting or climbing.',
    ],
    clinical:
      'Hamstring strains are among the most common sports injuries during sudden sprinting acceleration.',
    mnemonic: 'Hamstrings = "1 Biceps, 2 Semis" (Biceps femoris, Semitendinosus, Semimembranosus).',
    focusTarget: [0.16, -0.22, -0.1],
    cameraOffset: [0.8, -0.16, -1.35],
  },
  gastrocnemius: {
    id: 'gastrocnemius',
    name: 'Gastrocnemius & Soleus (Calf)',
    latin: 'Musculus triceps surae',
    layer: 'muscular',
    system: 'Muscular System',
    region: 'Posterior Leg',
    summary:
      'Superficial two-headed calf muscle (gastrocnemius) and deep soleus that plantarflex the ankle (pushing off the toes to walk or jump).',
    details: [
      'Both insert via the calcaneal (Achilles) tendon — the thickest and strongest tendon in the body — onto the heel bone.',
      'Innervation: Tibial nerve (S1–S2).',
    ],
    clinical:
      'Contraction of calf muscles compresses deep leg veins, acting as the "skeletal muscle pump" returning venous blood to the heart.',
    mnemonic: 'Calf = "Second Heart" because it pumps venous blood upward against gravity.',
    focusTarget: [0.16, -0.86, -0.09],
    cameraOffset: [0.75, -0.82, -1.3],
  },

  // === CIRCULATORY ===
  heart: {
    id: 'heart',
    name: 'Heart (Four-Chambered Pump)',
    latin: 'Cor',
    layer: 'circulatory',
    system: 'Cardiovascular System',
    region: 'Middle Mediastinum',
    summary:
      'Fist-sized hollow muscular organ beating ~100,000 times a day (~5 L/min at rest) to drive blood through both pulmonary and systemic circulations.',
    details: [
      'Right side (RA → Tricuspid → RV) pumps deoxygenated blood to the lungs via the pulmonary artery.',
      'Left side (LA → Mitral/Bicuspid → LV) has a wall 3× thicker to pump oxygenated blood through the aorta to the entire body.',
      'Natural pacemaker: Sinoatrial (SA) node in the right atrium initiates each electrical impulse.',
    ],
    clinical:
      'Switch to the Blood Flow Lab tab to adjust Heart Rate (BPM) and watch red/blue blood circulate through all four chambers!',
    mnemonic: 'Heart valves in blood-flow order: "Try Pulling My Aorta" — Tricuspid, Pulmonary, Mitral, Aortic.',
    focusTarget: [0.03, 1.0, 0.08],
    cameraOffset: [0.35, 1.05, 0.95],
  },
  arteries: {
    id: 'arteries',
    name: 'Arterial Tree (Aorta & Major Arteries)',
    latin: 'Aorta et Arteriae',
    layer: 'circulatory',
    system: 'Cardiovascular System',
    region: 'Systemic Circuit',
    summary:
      'High-pressure elastic and muscular vessels carrying oxygen-rich blood away from the heart to all organs and tissues.',
    details: [
      'Aortic arch gives off 3 major branches: Brachiocephalic trunk, Left Common Carotid, and Left Subclavian artery.',
      'Thick tunica media (smooth muscle + elastin) stretches during systole and recoils during diastole to maintain continuous flow.',
      'Exception: Pulmonary arteries carry deoxygenated blood from the right ventricle to the lungs.',
    ],
    clinical:
      'Radial artery at the wrist and carotid artery in the neck are key clinical pulse-check points.',
    mnemonic: '"Arteries carry blood AWAY from the heart" (A = Away).',
    focusTarget: [0, 0.72, 0.04],
    cameraOffset: [0.5, 0.85, 1.4],
  },
  veins: {
    id: 'veins',
    name: 'Venous Tree (Venae Cavae & Veins)',
    latin: 'Venae cavae et Venae',
    layer: 'circulatory',
    system: 'Cardiovascular System',
    region: 'Systemic Circuit',
    summary:
      'Low-pressure capacitance vessels equipped with one-way valves that return deoxygenated blood back to the right atrium of the heart.',
    details: [
      'Superior Vena Cava (SVC) drains head, neck, and upper limbs; Inferior Vena Cava (IVC) drains abdomen, pelvis, and lower limbs.',
      'Veins hold ~60–65% of total blood volume at any given time and rely on one-way valves + muscle contraction to prevent backflow.',
      'Exception: Pulmonary veins carry freshly oxygenated blood from the lungs to the left atrium.',
    ],
    clinical:
      'Incompetent venous valves in the legs lead to varicose veins; blood clots in deep leg veins cause Deep Vein Thrombosis (DVT).',
    mnemonic: '"Veins Visit the heart" — always returning blood toward the heart.',
    focusTarget: [-0.05, 0.68, 0.04],
    cameraOffset: [-0.5, 0.82, 1.4],
  },

  // === RESPIRATORY ===
  trachea: {
    id: 'trachea',
    name: 'Trachea & Bronchi (Airways)',
    latin: 'Trachea et Bronchi',
    layer: 'respiratory',
    system: 'Respiratory System',
    region: 'Neck & Superior Mediastinum',
    summary:
      'Flexible windpipe reinforced by 16–20 C-shaped hyaline cartilage rings that keeps the airway open and splits into left and right main bronchi at the carina.',
    details: [
      'Lined by pseudostratified ciliated columnar epithelium with goblet cells ("mucociliary escalator" trapping dust & microbes).',
      'Right main bronchus is wider, shorter, and more vertical than the left.',
    ],
    clinical:
      'Because the right main bronchus is steeper and wider, accidentally inhaled objects most often lodge in the right lung.',
    mnemonic: 'Carina splits at T4–T5 (same level as the Sternal Angle!).',
    focusTarget: [0, 1.24, 0.04],
    cameraOffset: [0.35, 1.28, 0.95],
  },
  lungs: {
    id: 'lungs',
    name: 'Lungs (Right & Left)',
    latin: 'Pulmones',
    layer: 'respiratory',
    system: 'Respiratory System',
    region: 'Thoracic Cavity',
    summary:
      'Spongy, elastic paired organs containing ~300–500 million alveoli that provide a ~70 m² membrane for O₂ and CO₂ gas exchange.',
    details: [
      'Right lung has 3 lobes (superior, middle, inferior); Left lung has 2 lobes plus the cardiac notch to accommodate the heart.',
      'Surrounded by a double-layered pleural membrane with lubricating fluid that couples lung expansion to chest wall movement.',
    ],
    clinical:
      'Open the Chemical Lab tab to zoom right into an alveolus and watch O₂ bind hemoglobin while CO₂ diffuses out!',
    mnemonic: 'Right lung = 3 lobes ("Right has 3, Left leaves room for the heart so only 2").',
    focusTarget: [0, 1.02, 0.06],
    cameraOffset: [0.45, 1.08, 1.25],
  },

  // === NERVOUS ===
  brain: {
    id: 'brain',
    name: 'Brain (Cerebrum, Cerebellum & Brainstem)',
    latin: 'Encephalon',
    layer: 'nervous',
    system: 'Nervous System',
    region: 'Cranial Cavity',
    summary:
      'Command center of the nervous system (~86 billion neurons) controlling consciousness, thought, memory, movement, senses, and vital autonomic functions.',
    details: [
      'Cerebrum has 4 lobes: Frontal (decision/motor), Parietal (touch/space), Temporal (hearing/memory), Occipital (vision).',
      'Cerebellum ("little brain") coordinates balance, posture, and smooth precision movement.',
      'Brainstem (midbrain, pons, medulla oblongata) regulates heart rate, breathing rhythm, and blood pressure.',
    ],
    clinical:
      'Despite being only ~2% of body weight, the brain consumes ~20% of the body\'s oxygen and glucose.',
    mnemonic: 'Brain lobes: "F-POT" — Frontal (front), Parietal (top), Occipital (back/eyes), Temporal (temples/ears).',
    focusTarget: [0, 1.6, 0.0],
    cameraOffset: [0.35, 1.68, 0.95],
  },
  spinal_cord: {
    id: 'spinal_cord',
    name: 'Spinal Cord & Peripheral Nerves',
    latin: 'Medulla spinalis',
    layer: 'nervous',
    system: 'Nervous System',
    region: 'Vertebral Canal',
    summary:
      'Cylindrical neural superhighway relaying sensory signals upward to the brain, motor commands downward to muscles, and coordinating rapid spinal reflexes.',
    details: [
      'Extends from the foramen magnum to vertebral level L1–L2, continuing as the cauda equina ("horse\'s tail") nerve roots.',
      'Gives off 31 pairs of spinal nerves (8 Cervical, 12 Thoracic, 5 Lumbar, 5 Sacral, 1 Coccygeal).',
      'Gray matter (butterfly H-shape) lies inside; white matter tracts surround it.',
    ],
    clinical:
      'Dorsal roots carry Sensory (afferent) signals IN; Ventral roots carry Motor (efferent) commands OUT.',
    mnemonic: '"SAME DAVE" — Sensory Afferent, Motor Efferent | Dorsal Afferent, Ventral Efferent.',
    focusTarget: [0, 0.85, -0.09],
    cameraOffset: [0.8, 0.9, -1.05],
  },

  // === DIGESTIVE ===
  liver: {
    id: 'liver',
    name: 'Liver & Gallbladder',
    latin: 'Hepar et Vesica biliaris',
    layer: 'digestive',
    system: 'Digestive System',
    region: 'Right Upper Quadrant (Abdomen)',
    summary:
      'The body\'s largest internal organ and metabolic factory (~1.5 kg): detoxifies blood, produces bile for fat digestion, stores glycogen, and synthesizes plasma proteins.',
    details: [
      'Receives dual blood supply: ~75% nutrient-rich venous blood from the Hepatic Portal Vein and ~25% oxygenated blood from the Hepatic Artery.',
      'Gallbladder sits tucked under the liver to concentrate and store bile, releasing it into the duodenum after fatty meals.',
      'Remarkable capacity to regenerate functional tissue after injury.',
    ],
    clinical:
      'Bilirubin buildup from impaired liver function or blocked bile ducts causes yellow discoloration of skin and sclera (jaundice).',
    mnemonic: 'Liver = "The 500-Function Chemical Plant" (Bile, Blood detox, Glycogen storage, Clotting factors, Albumin).',
    focusTarget: [-0.09, 0.72, 0.08],
    cameraOffset: [-0.45, 0.76, 1.05],
  },
  stomach: {
    id: 'stomach',
    name: 'Stomach',
    latin: 'Gaster / Ventriculus',
    layer: 'digestive',
    system: 'Digestive System',
    region: 'Left Upper Quadrant (Abdomen)',
    summary:
      'J-shaped muscular reservoir that churns food mechanically and breaks down proteins chemically using hydrochloric acid (pH ~1.5–2) and pepsin.',
    details: [
      'Four regions: Cardia, Fundus, Body, and Pylorus (guarded by the pyloric sphincter).',
      'Parietal cells secrete HCl and Intrinsic Factor (essential for Vitamin B12 absorption); Chief cells secrete pepsinogen.',
      'A thick bicarbonate-rich mucus layer protects the stomach wall from digesting itself.',
    ],
    clinical:
      'Helicobacter pylori infection or chronic NSAID use weakens the mucosal barrier, leading to peptic ulcers.',
    mnemonic: 'Stomach cells: "Parietal = pH (HCl) + B12"; "Chief = Chews protein (Pepsinogen)".',
    focusTarget: [0.09, 0.69, 0.08],
    cameraOffset: [0.45, 0.74, 1.05],
  },
  intestines: {
    id: 'intestines',
    name: 'Small & Large Intestines',
    latin: 'Intestinum tenue et crassum',
    layer: 'digestive',
    system: 'Digestive System',
    region: 'Abdominal Cavity',
    summary:
      'The Small Intestine (~6 m) completes chemical digestion and absorbs ~90% of nutrients; the Large Intestine (~1.5 m) absorbs water, electrolytes, and Vitamin K from gut bacteria.',
    details: [
      'Small intestine sections: Duodenum (pancreatic enzymes & bile enter here), Jejunum (main absorption), Ileum (B12 & bile salts).',
      'Villi and microvilli amplify the small intestine\'s absorptive surface area dramatically.',
      'Large intestine frames the abdomen: Cecum (+ Appendix) → Ascending → Transverse → Descending → Sigmoid Colon → Rectum.',
    ],
    clinical:
      'Appendicitis classically starts as vague pain around the belly button before localizing to the Right Lower Quadrant (McBurney\'s point).',
    mnemonic: 'Small intestine order: "DJI" (like the drone!) — Duodenum, Jejunum, Ileum.',
    focusTarget: [0, 0.45, 0.08],
    cameraOffset: [0.35, 0.5, 1.15],
  },

  // === URINARY & LYMPHATIC ===
  kidneys: {
    id: 'kidneys',
    name: 'Kidneys & Ureters',
    latin: 'Renes et Ureteres',
    layer: 'urinary',
    system: 'Urinary System',
    region: 'Retroperitoneal (Posterior Abdomen)',
    summary:
      'Bean-shaped paired filters (~1 million nephrons each) that filter ~180 L of plasma daily to excrete metabolic waste (urea), balance water/electrolytes, and regulate blood pressure.',
    details: [
      'Right kidney sits slightly lower than the left kidney due to the large liver above it.',
      'Three core nephron steps: Glomerular Filtration → Tubular Reabsorption → Tubular Secretion.',
      'Also produce Erythropoietin (stimulates RBC production) and Renin (blood pressure control via RAAS).',
    ],
    clinical:
      'Kidney stones (renal calculi) passing down the narrow ureters cause severe flank pain radiating to the groin.',
    mnemonic: 'Kidney functions: "A WET BED" — Acid-base, Water, Electrolytes, Toxins, Blood pressure, Erythropoietin, Vitamin D activation.',
    focusTarget: [0.1, 0.62, -0.06],
    cameraOffset: [0.65, 0.66, -1.0],
  },
  bladder: {
    id: 'bladder',
    name: 'Urinary Bladder',
    latin: 'Vesica urinaria',
    layer: 'urinary',
    system: 'Urinary System',
    region: 'Pelvic Cavity',
    summary:
      'Expandable hollow muscular sac lined with transitional epithelium (urothelium) that stores urine (~400–600 mL) until micturition (urination).',
    details: [
      'Detrusor smooth muscle contracts under parasympathetic control during urination.',
      'Internal urethral sphincter is involuntary (smooth muscle); External urethral sphincter is voluntary (skeletal muscle).',
    ],
    clinical:
      'Transitional epithelium stretches smoothly as the bladder fills without tearing or leaking urine.',
    mnemonic: 'Trigone = smooth triangular floor at the bladder base formed by the 2 ureter openings + 1 urethra exit.',
    focusTarget: [0, 0.22, 0.07],
    cameraOffset: [0.35, 0.28, 1.0],
  },
  spleen: {
    id: 'spleen',
    name: 'Spleen',
    latin: 'Splen / Lien',
    layer: 'urinary',
    system: 'Lymphatic / Immune System',
    region: 'Left Upper Quadrant (Under Ribs 9–11)',
    summary:
      'Largest lymphatic organ: filters aged red blood cells (red pulp), mounts immune responses against blood-borne bacteria (white pulp), and stores platelets.',
    details: [
      'Protected posteriorly by left ribs 9–11, tucked laterally behind the stomach.',
      'Recycles iron from hemoglobin of worn-out red blood cells (after their ~120-day lifespan).',
    ],
    clinical:
      'Because it is highly vascular and fragile, blunt trauma to the left lower ribs can cause a splenic rupture and internal bleeding.',
    mnemonic: 'Spleen "1–3–5–7–9–11 Rule": 1×3×5 inches, ~7 oz weight, lies under ribs 9–11!',
    focusTarget: [0.16, 0.72, -0.02],
    cameraOffset: [0.75, 0.76, 0.9],
  },
};

export const ANATOMY_LIST = Object.values(ANATOMY_STRUCTURES);

export const QUIZ_QUESTIONS = [
  {
    id: 'q1',
    type: 'click3d',
    targetId: 'heart',
    prompt: 'Click the 4-chambered muscular organ whose left wall is 3× thicker to pump blood through the aorta.',
    hint: 'Look in the middle chest (mediastinum), slightly tilted to the left.',
    layerFocus: ['circulatory', 'skeletal'],
  },
  {
    id: 'q2',
    type: 'click3d',
    targetId: 'diaphragm',
    prompt: 'Locate the dome-shaped skeletal muscle innervated by the phrenic nerve (C3–C5) that drives ~75% of breathing.',
    hint: 'It sits directly beneath the lungs, separating the chest from the abdomen.',
    layerFocus: ['muscular', 'respiratory', 'skeletal'],
  },
  {
    id: 'q3',
    type: 'click3d',
    targetId: 'femur',
    prompt: 'Click the longest and strongest bone in the human body.',
    hint: 'Check the upper leg (thigh) — you may want to peel back the muscles!',
    layerFocus: ['skeletal'],
  },
  {
    id: 'q4',
    type: 'click3d',
    targetId: 'liver',
    prompt: 'Click the largest internal organ that produces bile and receives 75% of its blood from the hepatic portal vein.',
    hint: 'Located in the Right Upper Quadrant of the abdomen (the viewer\'s left side of the body!).',
    layerFocus: ['digestive', 'skeletal'],
  },
  {
    id: 'q5',
    type: 'click3d',
    targetId: 'biceps_brachii',
    prompt: 'Click the two-headed anterior arm muscle that supinates the forearm and flexes the elbow.',
    hint: 'Look at the front of the upper arm.',
    layerFocus: ['muscular', 'skeletal'],
  },
  {
    id: 'q6',
    type: 'click3d',
    targetId: 'kidneys',
    prompt: 'Rotate to the back and click the retroperitoneal organs that filter ~180 L of blood plasma each day.',
    hint: 'Rotate the model to view the lower back (posterior abdomen), right below the lower ribs.',
    layerFocus: ['urinary', 'skeletal'],
  },
  {
    id: 'q7',
    type: 'click3d',
    targetId: 'brain',
    prompt: 'Click the organ that weighs only ~2% of body mass yet uses ~20% of total oxygen and glucose.',
    hint: 'Hide or look inside the skull!',
    layerFocus: ['nervous', 'skeletal'],
  },
  {
    id: 'q8',
    type: 'click3d',
    targetId: 'lungs',
    prompt: 'Click the paired respiratory organs where ~300–500 million alveoli perform O₂/CO₂ gas exchange.',
    hint: 'Look inside the ribcage on both sides of the heart.',
    layerFocus: ['respiratory', 'skeletal'],
  },
  {
    id: 'q9',
    type: 'click3d',
    targetId: 'stomach',
    prompt: 'Click the J-shaped organ where parietal cells secrete HCl (pH ~1.5) and intrinsic factor.',
    hint: 'Look in the Left Upper Quadrant of the abdomen, opposite the liver.',
    layerFocus: ['digestive', 'skeletal'],
  },
  {
    id: 'q10',
    type: 'click3d',
    targetId: 'forearm_bones',
    prompt: 'Click the paired forearm bones (lateral Radius on the thumb side, medial Ulna on the pinky side).',
    hint: 'Check the lower arm between the elbow and wrist.',
    layerFocus: ['skeletal'],
  },
];
