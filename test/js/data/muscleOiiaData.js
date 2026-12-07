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
  }
};
