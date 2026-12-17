/**
 * High-Yield Medical School Muscle O·I·I·A Reference & 1-Question Active-Recall Mini-Quizzes
 * Covers all 6 Extraocular Eye Muscles (CN III / IV / VI) + Upper & Lower Limb Biomechanics!
 */
export const MUSCLE_OIIA_BANK = {
  // === 6 EXTRAOCULAR EYE MUSCLES (LR6 SO4, REST CN III) ===
  lateral_rectus: {
    name: 'Lateral Rectus (LR)',
    nerveBadge: 'CN VI · Abducens',
    origin: 'Common tendinous ring (Annulus of Zinn)',
    insertion: 'Lateral sclera (posterior to corneoscleral limbus)',
    innervation: 'Abducens Nerve (CN VI)',
    action: 'Pure ABDUCTION (moves eyeball laterally outward)',
    quiz: {
      q: 'A patient cannot abduct their right eye past midline and develops horizontal diplopia worse on right gaze. Which nerve is injured?',
      opts: ['Oculomotor (CN III)', 'Trochlear (CN IV)', 'Abducens (CN VI)'],
      ans: 2,
      exp: 'CN VI innervates the Lateral Rectus (mnemonic: LR6). Injury causes medial deviation (esotropia) and inability to abduct.'
    }
  },
  medial_rectus: {
    name: 'Medial Rectus (MR)',
    nerveBadge: 'CN III · Oculomotor',
    origin: 'Common tendinous ring (Annulus of Zinn)',
    insertion: 'Medial sclera',
    innervation: 'Inferior division of Oculomotor Nerve (CN III)',
    action: 'Pure ADDUCTION (moves eyeball medially toward nose)',
    quiz: {
      q: 'During near-vision convergence, which pair of extraocular muscles contracts simultaneously in both eyes?',
      opts: ['Lateral Recti', 'Medial Recti', 'Superior Obliques'],
      ans: 1,
      exp: 'Both Medial Recti (CN III) adduct the eyes inward during accommodation/convergence.'
    }
  },
  superior_rectus: {
    name: 'Superior Rectus (SR)',
    nerveBadge: 'CN III · Oculomotor',
    origin: 'Superior Annulus of Zinn',
    insertion: 'Superior sclera',
    innervation: 'Superior division of Oculomotor Nerve (CN III)',
    action: 'Elevation (strongest when abducted), Adduction, Intorsion',
    quiz: {
      q: 'To isolate the Superior Rectus clinically during a cranial nerve exam, ask the patient to look:',
      opts: ['Up and outward (abducted)', 'Up and inward (adducted)', 'Down and inward'],
      ans: 0,
      exp: 'When the eye is abducted laterally, the Superior Rectus axis aligns straight with the visual axis, making it a pure elevator.'
    }
  },
  inferior_rectus: {
    name: 'Inferior Rectus (IR)',
    nerveBadge: 'CN III · Oculomotor',
    origin: 'Inferior Annulus of Zinn',
    insertion: 'Inferior sclera',
    innervation: 'Inferior division of Oculomotor Nerve (CN III)',
    action: 'Depression (strongest when abducted), Adduction, Extorsion',
    quiz: {
      q: 'Which extraocular muscle is most commonly entrapped in an orbital floor blowout fracture?',
      opts: ['Superior Oblique', 'Inferior Rectus', 'Lateral Rectus'],
      ans: 1,
      exp: 'Orbital floor fractures into the maxillary sinus trap the Inferior Rectus, restricting upward gaze!'
    }
  },
  superior_oblique: {
    name: 'Superior Oblique (SO)',
    nerveBadge: 'CN IV · Trochlear',
    origin: 'Sphenoid body (tendon loops through medial Trochlea pulley!)',
    insertion: 'Superolateral posterior sclera',
    innervation: 'Trochlear Nerve (CN IV)',
    action: 'Depression in ADDUCTION (reading / walking downstairs) & Intorsion',
    quiz: {
      q: 'A patient tilts their head away from the affected eye and struggles to walk downstairs due to vertical diplopia. Which muscle is paralyzed?',
      opts: ['Inferior Oblique (CN III)', 'Superior Oblique (CN IV)', 'Inferior Rectus (CN III)'],
      ans: 1,
      exp: 'CN IV (SO4) palsy weakens depression in adduction and intorsion; patients tilt their head toward the unaffected side to compensate.'
    }
  },
  inferior_oblique: {
    name: 'Inferior Oblique (IO)',
    nerveBadge: 'CN III · Oculomotor',
    origin: 'Anteromedial orbital floor (maxilla — NOT Annulus of Zinn!)',
    insertion: 'Inferolateral posterior sclera',
    innervation: 'Inferior division of Oculomotor Nerve (CN III)',
    action: 'Elevation in ADDUCTION (looking up & inward) & Extorsion',
    quiz: {
      q: 'Which extraocular muscle is the ONLY one that does NOT arise from the posterior orbital apex / Annulus of Zinn?',
      opts: ['Superior Oblique', 'Inferior Oblique', 'Medial Rectus'],
      ans: 1,
      exp: 'The Inferior Oblique originates anteriorly on the medial orbital floor of the maxilla.'
    }
  },

  // === UPPER & LOWER LIMB BIOMECHANICS ===
  biceps_brachii: {
    name: 'Biceps Brachii',
    nerveBadge: 'Musculocutaneous (C5–C6)',
    origin: 'Long head: Supraglenoid tubercle · Short head: Coracoid process',
    insertion: 'Radial tuberosity & bicipital aponeurosis',
    innervation: 'Musculocutaneous Nerve (C5–C6)',
    action: 'Powerful forearm SUPINATION (when flexed) & elbow flexion',
    quiz: {
      q: 'What is the single strongest mechanical action of the Biceps Brachii when the elbow is flexed at 90°?',
      opts: ['Forearm Pronation', 'Forearm Supination', 'Shoulder Extension'],
      ans: 1,
      exp: 'Because it wraps around the radial tuberosity, Biceps Brachii is the prime supinator of the flexed forearm (e.g., turning a screwdriver!).'
    }
  },
  quadriceps: {
    name: 'Quadriceps Femoris',
    nerveBadge: 'Femoral Nerve (L2–L4)',
    origin: 'AIIS (Rectus Femoris) & femoral shaft (Vasti)',
    insertion: 'Tibial tuberosity via Patella & Patellar Ligament',
    innervation: 'Femoral Nerve (L2–L4)',
    action: 'Primary KNEE EXTENSION (Rectus Femoris also flexes hip)',
    quiz: {
      q: 'Tapping the patellar tendon tests the knee-jerk myotatic reflex mediated by which nerve & spinal levels?',
      opts: ['Sciatic Nerve (L4–S3)', 'Femoral Nerve (L2–L4)', 'Obturator Nerve (L2–L4)'],
      ans: 1,
      exp: 'Patellar reflex tests Femoral Nerve (L3–L4 dominant), contracting Quadriceps to extend the knee.'
    }
  },
  gastroc_soleus: {
    name: 'Gastrocnemius, Soleus & Achilles',
    nerveBadge: 'Tibial Nerve (S1–S2)',
    origin: 'Femoral condyles (Gastroc) & posterior tibia/fibula (Soleus)',
    insertion: 'Posterior Calcaneus tuberosity via Achilles Tendon',
    innervation: 'Tibial Nerve (S1–S2)',
    action: 'Powerful ANKLE PLANTARFLEXION (heel-raise & push-off in gait)',
    quiz: {
      q: 'Squeezing a patient’s calf fails to produce plantarflexion of the foot (positive Thompson Test). What is the diagnosis?',
      opts: ['Plantar Fasciitis', 'Achilles Tendon Rupture', 'Common Fibular Nerve Palsy'],
      ans: 1,
      exp: 'A positive Thompson Test confirms complete rupture of the Achilles (calcaneal) tendon!'
    }
  },
  plantar_fascia: {
    name: 'Plantar Aponeurosis (Windlass)',
    nerveBadge: 'Arch Stabilizer · S1–S2',
    origin: 'Medial calcaneal tubercle (heel)',
    insertion: 'Proximal phalanges & plantar plates of all 5 toes',
    innervation: 'Sensory via Medial Calcaneal & Plantar Nerves',
    action: 'Windlass Mechanism: toe extension tightens fascia to raise & lock the foot arch during Push-Off!',
    quiz: {
      q: 'During Terminal Stance / Toe-Off, dorsiflexion of the hallux tightens the Plantar Fascia and elevates the medial arch. This is called the:',
      opts: ['Trendelenburg Sign', 'Windlass Mechanism', 'Drawer Mechanism'],
      ans: 1,
      exp: 'Hicks’ Windlass Mechanism turns the flexible shock-absorbing foot into a rigid propulsion lever for push-off.'
    }
  },
  diaphragm: {
    name: 'Thoracic Diaphragm',
    nerveBadge: 'Phrenic Nerve (C3–C5)',
    origin: 'Xiphoid process, lower 6 ribs/costal cartilages & L1–L3 lumbar crura',
    insertion: 'Central Tendon of the Diaphragm (Caval hiatus at T8!)',
    innervation: 'Phrenic Nerve (C3, C4, C5 — "keeps the diaphragm alive!")',
    action: 'Contracts & flattens downward during inspiration (~75% of quiet tidal volume via Boyle’s Law)',
    quiz: {
      q: 'At which vertebral level does the Inferior Vena Cava pierce the Central Tendon of the Diaphragm?',
      opts: ['T8 (I Ate 10 Eggs At 12)', 'T10', 'T12'],
      ans: 0,
      exp: 'Mnemonic "I Ate (8) 10 Eggs At 12": IVC at T8 (Central Tendon), Esophagus/Vagus at T10, Aorta/Thoracic Duct/Azygos at T12.'
    }
  },
  // === CHEWING / TMJ MASTICATION (CN V3 MANDIBULAR NERVE) ===
  masseter: {
    name: 'Masseter (Prime Bite Muscle)',
    nerveBadge: 'Mandibular Nerve (CN V3)',
    origin: 'Zygomatic arch (inferior border & medial surface)',
    insertion: 'Lateral surface of Ramus & Angle of Mandible',
    innervation: 'Masseteric branch of Mandibular Nerve (CN V3)',
    action: 'Powerfully ELEVATES (closes) mandible & protrudes jaw (~200 lb bite force!)',
    quiz: {
      q: 'All 4 primary muscles of mastication (Masseter, Temporalis, Medial & Lateral Pterygoids) are innervated by which nerve?',
      opts: ['Facial Nerve (CN VII)', 'Mandibular Division of Trigeminal (CN V3)', 'Hypoglossal Nerve (CN XII)'],
      ans: 1,
      exp: 'Muscles of mastication derive from the 1st pharyngeal arch and are ALL supplied by CN V3 (Mandibular nerve) — NOT CN VII!'
    }
  },
  temporalis: {
    name: 'Temporalis (Fan-Shaped Elevator)',
    nerveBadge: 'Mandibular Nerve (CN V3)',
    origin: 'Temporal fossa & temporal fascia of skull',
    insertion: 'Coronoid process & anterior ramus of Mandible',
    innervation: 'Deep temporal branches of Mandibular Nerve (CN V3)',
    action: 'ELEVATES mandible (anterior fibers) & RETRACTS jaw posteriorly (posterior fibers)',
    quiz: {
      q: 'Which bony process of the mandible serves as the insertion point of the fan-shaped Temporalis muscle?',
      opts: ['Mandibular condyle', 'Coronoid process', 'Mental protuberance'],
      ans: 1,
      exp: 'Temporalis passes deep to the zygomatic arch to insert onto the Coronoid process of the mandible.'
    }
  },
  lateral_pterygoid: {
    name: 'Lateral Pterygoid (Jaw Opener)',
    nerveBadge: 'Mandibular Nerve (CN V3)',
    origin: 'Lateral pterygoid plate & greater wing of Sphenoid',
    insertion: 'Neck of Mandibular Condyle & TMJ Articular Disc',
    innervation: 'Mandibular Nerve (CN V3)',
    action: 'ONLY mastication muscle that OPENS (depresses) jaw + protrudes mandible anteriorly!',
    quiz: {
      q: 'Which muscle of mastication is the ONLY one that DEPRESSES (opens) the mandible and pulls the TMJ disc forward?',
      opts: ['Masseter', 'Medial Pterygoid', 'Lateral Pterygoid'],
      ans: 2,
      exp: 'Lateral Pterygoid ("Lateral Lowers") opens the jaw; unilateral CN V3 injury causes the jaw to deviate TOWARD the injured side on opening!'
    }
  },
  // === HIP FLEXION & PELVIC STABILITY ===
  iliopsoas: {
    name: 'Iliopsoas (Psoas Major + Iliacus)',
    nerveBadge: 'Lumbar Plexus L1–L3 · Femoral',
    origin: 'T12–L5 vertebrae (Psoas Major) & Iliac Fossa (Iliacus)',
    insertion: 'Lesser Trochanter of Femur (passes deep to inguinal ligament!)',
    innervation: 'Anterior rami L1–L3 (Psoas) & Femoral Nerve L2–L3 (Iliacus)',
    action: 'SINGLE STRONGEST HIP FLEXOR (lifts thigh forward for walking/stairs & flexes trunk)',
    quiz: {
      q: 'A patient with retrocecal appendicitis experiences sharp right lower quadrant pain on passive right hip extension (positive Psoas Sign). Where does Iliopsoas insert?',
      opts: ['Greater trochanter of femur', 'Lesser trochanter of femur', 'Ischial tuberosity'],
      ans: 1,
      exp: 'Iliopsoas inserts onto the Lesser Trochanter of the femur; retrocecal inflammation irritates the Psoas fascia on hip extension.'
    }
  },
  gluteus_medius: {
    name: 'Gluteus Medius & Minimus',
    nerveBadge: 'Superior Gluteal Nerve (L4–S1)',
    origin: 'External iliac surface between anterior & posterior gluteal lines',
    insertion: 'Greater Trochanter of Femur',
    innervation: 'Superior Gluteal Nerve (L4–S1)',
    action: 'ABDUCTS hip & keeps pelvis LEVEL during single-leg stance (prevents Trendelenburg hip drop!)',
    quiz: {
      q: 'When standing on the RIGHT leg alone, the patient’s LEFT hip drops downward (positive Trendelenburg Sign). Which nerve is injured?',
      opts: ['Right Superior Gluteal Nerve', 'Left Superior Gluteal Nerve', 'Right Inferior Gluteal Nerve'],
      ans: 0,
      exp: 'The stance-leg (RIGHT) Gluteus Medius (Right Superior Gluteal Nerve) holds the contralateral (LEFT) pelvis level ("pelvis drops to the sound side").'
    }
  },
  gluteus_maximus: {
    name: 'Gluteus Maximus',
    nerveBadge: 'Inferior Gluteal Nerve (L5–S2)',
    origin: 'Posterior ilium, dorsal sacrum & sacrotuberous ligament',
    insertion: 'Iliotibial (IT) tract & Gluteal tuberosity of Femur',
    innervation: 'Inferior Gluteal Nerve (L5–S2)',
    action: 'POWERFUL HIP EXTENSION (rising from a chair, climbing stairs, sprinting) & external rotation',
    quiz: {
      q: 'A patient after posterior hip dislocation struggles to climb stairs or stand up from a seated chair without using their arms. Which nerve is injured?',
      opts: ['Superior Gluteal Nerve', 'Inferior Gluteal Nerve', 'Obturator Nerve'],
      ans: 1,
      exp: 'Inferior Gluteal Nerve (L5–S2) supplies Gluteus Maximus — the primary hip extensor needed to rise from a chair or climb stairs!'
    }
  },
  triceps_brachii: {
    name: 'Triceps Brachii (3 Heads)',
    nerveBadge: 'Radial Nerve (C6–C8)',
    origin: 'Infraglenoid tubercle (Long head) & posterior Humerus (Lat/Med heads)',
    insertion: 'Olecranon process of Ulna',
    innervation: 'Radial Nerve (C6–C8 — passes through Spiral Groove of Humerus!)',
    action: 'Primary ELBOW EXTENSION (antagonist to Biceps/Brachialis)',
    quiz: {
      q: 'A mid-shaft humeral fracture injures the Radial Nerve in the spiral groove. Why is elbow extension often PARTIALLY preserved?',
      opts: ['Ulnar nerve supplies Triceps', 'Proximal branches to the Long Head arise ABOVE the spiral groove', 'Biceps compensates for extension'],
      ans: 1,
      exp: 'Branches to the Long Head of Triceps arise in the axilla BEFORE the spiral groove — so wrist drop occurs while triceps extension is often spared!'
    }
  },
  hamstrings: {
    name: 'Hamstrings (Biceps Fem · Semitend · Semimemb)',
    nerveBadge: 'Sciatic / Tibial (L5–S2)',
    origin: 'Ischial tuberosity (short head of Biceps Femoris from linea aspera)',
    insertion: 'Fibular head (lateral) & medial proximal Tibia (Pes Anserinus)',
    innervation: 'Tibial division of Sciatic Nerve (short head of Biceps = Common Fibular!)',
    action: 'KNEE FLEXION & HIP EXTENSION (biarticular posterior thigh group)',
    quiz: {
      q: 'Which part of the Hamstrings is the ONLY one innervated by the Common Fibular (Peroneal) division of the Sciatic Nerve?',
      opts: ['Semitendinosus', 'Long head of Biceps Femoris', 'Short head of Biceps Femoris'],
      ans: 2,
      exp: 'The short head of Biceps Femoris arises from the femur (not ischial tuberosity) and is supplied by the Common Fibular division!'
    }
  },
  tibialis_anterior: {
    name: 'Tibialis Anterior (Dorsiflexor)',
    nerveBadge: 'Deep Fibular Nerve (L4–L5)',
    origin: 'Lateral condyle & upper lateral shaft of Tibia + interosseous membrane',
    insertion: 'Medial cuneiform & base of 1st Metatarsal',
    innervation: 'Deep Fibular (Peroneal) Nerve (L4–L5)',
    action: 'ANKLE DORSIFLEXION (lifts toes during Swing phase) & foot INVERSION',
    quiz: {
      q: 'Injury to the Common/Deep Fibular Nerve at the fibular neck paralyzes Tibialis Anterior, producing which classic gait?',
      opts: ['Trendelenburg waddling gait', 'High-stepping "Foot Drop" gait', 'Ataxic wide-based gait'],
      ans: 1,
      exp: 'Without Tibialis Anterior dorsiflexion, the toes drag on the floor, forcing a high-stepping gait (Foot Drop)!'
    }
  }
};
