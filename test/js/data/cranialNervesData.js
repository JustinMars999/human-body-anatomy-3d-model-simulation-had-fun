/**
 * Complete High-Yield Cranial Nerves I–XII Interactive Pocket Atlas
 * Mnemonic: "Oh Oh Oh To Touch And Feel Very Green Vegetables AH!"
 * Modality: "Some Say Marry Money But My Brother Says Big Brains Matter Most"
 */
export const CRANIAL_NERVES_12 = [
  {
    id: 'cn1',
    num: 'CN I',
    name: 'Olfactory Nerve',
    modality: 'Sensory (S)',
    foramen: 'Cribriform plate of Ethmoid bone',
    function: 'Special sense of smell (ONLY sensory pathway that bypasses the Thalamus!).',
    lesion: 'Anosmia (loss of smell) after anterior skull base / head trauma shearing olfactory filaments; Kallmann syndrome.',
    quiz: {
      q: 'Which cranial nerve bypasses the thalamus on its primary projection to the cortex?',
      opts: ['Optic (CN II)', 'Olfactory (CN I)', 'Vestibulocochlear (CN VIII)'],
      ans: 1,
      exp: 'CN I projects directly from the olfactory bulb to the piriform (primary olfactory) cortex without relaying in the thalamus.'
    }
  },
  {
    id: 'cn2',
    num: 'CN II',
    name: 'Optic Nerve',
    modality: 'Sensory (S)',
    foramen: 'Optic canal (Sphenoid)',
    function: 'Vision & afferent limb of the Pupillary Light Reflex.',
    lesion: 'Monocular blindness + Marcus Gunn pupil (RAPD); chiasm lesion (pituitary adenoma) causes bitemporal hemianopia!',
    quiz: {
      q: 'A pituitary macroadenoma compressing the optic chiasm produces which classic visual field defect?',
      opts: ['Bitemporal hemianopia', 'Left homonymous hemianopia', 'Monocular blindness'],
      ans: 0,
      exp: 'Crossing nasal retinal fibers at the optic chiasm carry temporal visual fields, causing bitemporal hemianopia ("tunnel vision").'
    }
  },
  {
    id: 'cn3',
    num: 'CN III',
    name: 'Oculomotor Nerve',
    modality: 'Motor (M) + Parasympathetic',
    foramen: 'Superior orbital fissure',
    function: 'SR, IR, MR, IO eye muscles, Levator palpebrae (eyelid), Pupillary sphincter (Edinger–Westphal).',
    lesion: 'Eye "Down & Out", drooping Ptosis, and blown dilated pupil (surgical emergency: rule out PCom artery aneurysm!).',
    quiz: {
      q: 'A sudden CN III palsy WITH a blown dilated pupil ("pupil-involving") demands urgent CTA to rule out:',
      opts: ['Cavernous sinus thrombosis only', 'Posterior Communicating (PCom) artery aneurysm', 'Diabetic neuropathy'],
      ans: 1,
      exp: 'Superficial parasympathetic fibers are compressed first by an expanding PCom aneurysm (diabetic ischemia spares the pupil!).'
    }
  },
  {
    id: 'cn4',
    num: 'CN IV',
    name: 'Trochlear Nerve',
    modality: 'Motor (M)',
    foramen: 'Superior orbital fissure',
    function: 'Innervates Superior Oblique (SO4) — depresses eye in adduction & intorts.',
    lesion: 'Vertical diplopia worse walking downstairs/reading; patient tilts head AWAY from the affected eye! (Only nerve exiting dorsal brainstem).',
    quiz: {
      q: 'Which cranial nerve is the ONLY one to exit from the posterior (dorsal) aspect of the brainstem?',
      opts: ['Abducens (CN VI)', 'Trochlear (CN IV)', 'Accessory (CN XI)'],
      ans: 1,
      exp: 'CN IV exits dorsally below the inferior colliculi, decussates immediately, and has the longest intracranial course.'
    }
  },
  {
    id: 'cn5',
    num: 'CN V',
    name: 'Trigeminal Nerve (V1·V2·V3)',
    modality: 'Both (B)',
    foramen: 'V1 Sup. orb. fissure · V2 Foramen rotundum · V3 Foramen ovale',
    function: 'Facial sensation (V1–V3), anterior 2/3 tongue general touch, Corneal reflex (afferent), Muscles of mastication (V3).',
    lesion: 'Trigeminal neuralgia (electric-shock facial pain — treat with Carbamazepine); jaw deviates TOWARD lesion side.',
    quiz: {
      q: 'Through which skull base foramen does the Mandibular division (V3) of the Trigeminal nerve exit?',
      opts: ['Foramen rotundum', 'Foramen ovale', 'Foramen spinosum'],
      ans: 1,
      exp: 'Mnemonic "Standing Room Only": Superior orbital fissure (V1), Rotundum (V2), Ovale (V3).'
    }
  },
  {
    id: 'cn6',
    num: 'CN VI',
    name: 'Abducens Nerve',
    modality: 'Motor (M)',
    foramen: 'Superior orbital fissure',
    function: 'Innervates Lateral Rectus (LR6) — pure lateral abduction of the eyeball.',
    lesion: 'Medial deviation (esotropia) & horizontal diplopia worse looking to the affected side (classic "false localizing sign" of raised ICP!).',
    quiz: {
      q: 'Which cranial nerve palsy is the classic "false localizing sign" of raised intracranial pressure (ICP)?',
      opts: ['CN VI (Abducens)', 'CN VII (Facial)', 'CN IX (Glossopharyngeal)'],
      ans: 0,
      exp: 'CN VI stretches sharply over the petrous temporal apex (Dorello canal) when raised ICP pushes the brainstem downward.'
    }
  },
  {
    id: 'cn7',
    num: 'CN VII',
    name: 'Facial Nerve',
    modality: 'Both (B) + Parasympathetic',
    foramen: 'Internal acoustic meatus → Stylomastoid foramen',
    function: 'Facial expression, anterior 2/3 tongue TASTE (Chorda tympani), Stapedius, Lacrimal/Salivary glands, Corneal reflex (efferent).',
    lesion: 'LMN (Bell palsy): entire half-face paralyzed including forehead! UMN (Stroke): forehead SPARED due to bilateral upper cortical supply.',
    quiz: {
      q: 'A patient has right lower facial droop but CAN still wrinkle their right forehead symmetrically. Where is the lesion?',
      opts: ['Right Facial nerve (LMN / Bell palsy)', 'Left motor cortex (UMN Stroke)', 'Right Stylomastoid foramen'],
      ans: 1,
      exp: 'Upper facial muscles receive bilateral cortical input, so a contralateral UMN stroke spares the forehead!'
    }
  },
  {
    id: 'cn8',
    num: 'CN VIII',
    name: 'Vestibulocochlear Nerve',
    modality: 'Sensory (S)',
    foramen: 'Internal acoustic meatus',
    function: 'Hearing (Cochlear division) and Balance / Equilibrium (Vestibular division).',
    lesion: 'Sensorineural hearing loss, tinnitus & vertigo (Vestibular Schwannoma at Cerebellopontine Angle — check NF2 if bilateral!).',
    quiz: {
      q: 'Bilateral Vestibular Schwannomas (Acoustic Neuromas) on CN VIII are pathognomonic for:',
      opts: ['Neurofibromatosis Type 1 (NF1)', 'Neurofibromatosis Type 2 (NF2)', 'Sturge–Weber Syndrome'],
      ans: 1,
      exp: 'NF2 (chromosome 22, merlin gene) classically presents with bilateral CN VIII vestibular schwannomas.'
    }
  },
  {
    id: 'cn9',
    num: 'CN IX',
    name: 'Glossopharyngeal Nerve',
    modality: 'Both (B) + Parasympathetic',
    foramen: 'Jugular foramen',
    function: 'Posterior 1/3 tongue taste & touch, Gag reflex (AFFERENT), Carotid sinus baroreceptor, Parotid gland secretion.',
    lesion: 'Loss of gag reflex (afferent limb) and loss of taste/sensation on posterior 1/3 of tongue.',
    quiz: {
      q: 'Which cranial nerve mediates the AFFERENT (sensory) limb of the pharyngeal Gag Reflex?',
      opts: ['Vagus (CN X)', 'Glossopharyngeal (CN IX)', 'Hypoglossal (CN XII)'],
      ans: 1,
      exp: 'CN IX is the sensory (afferent) limb of the gag reflex, while CN X (Vagus) is the motor (efferent) limb.'
    }
  },
  {
    id: 'cn10',
    num: 'CN X',
    name: 'Vagus Nerve',
    modality: 'Both (B) + Parasympathetic',
    foramen: 'Jugular foramen',
    function: 'Palate/pharynx/larynx motor (speech & swallowing), Gag reflex (EFFERENT), main thoracic/abdominal parasympathetic supply.',
    lesion: 'Hoarseness (recurrent laryngeal nerve), dysphagia, and UVULA deviates AWAY from the injured side!',
    quiz: {
      q: 'In a LEFT Vagus Nerve (CN X) lesion, when the patient says "Ahhh", which way does the uvula deviate?',
      opts: ['To the LEFT (toward lesion)', 'To the RIGHT (away from lesion)', 'Remains midline'],
      ans: 1,
      exp: 'The intact right levator veli palatini pulls the soft palate & uvula AWAY from the paralyzed left side.'
    }
  },
  {
    id: 'cn11',
    num: 'CN XI',
    name: 'Spinal Accessory Nerve',
    modality: 'Motor (M)',
    foramen: 'Foramen magnum (in) → Jugular foramen (out)',
    function: 'Sternocleidomastoid (turns head to OPPOSITE side) and Trapezius (shrugs shoulder).',
    lesion: 'Weak shoulder shrug on SAME side & weak head rotation to OPPOSITE side (risk during posterior triangle lymph node biopsy!).',
    quiz: {
      q: 'Contracting the RIGHT Sternocleidomastoid muscle rotates the chin toward which direction?',
      opts: ['To the RIGHT', 'To the LEFT', 'Pure neck extension'],
      ans: 1,
      exp: 'Each SCM turns the head contralaterally (right SCM turns face to the left) while flexing the neck ipsilaterally.'
    }
  },
  {
    id: 'cn12',
    num: 'CN XII',
    name: 'Hypoglossal Nerve',
    modality: 'Motor (M)',
    foramen: 'Hypoglossal canal',
    function: 'All intrinsic and extrinsic tongue muscles EXCEPT Palatoglossus (CN X).',
    lesion: 'LMN lesion: tongue atrophy, fasciculations, and tongue deviates TOWARD the injured side ("Licks the Lesion")!',
    quiz: {
      q: 'A patient protrudes their tongue and it deviates sharply to the LEFT with left-sided atrophy. Which nerve is injured?',
      opts: ['Right Hypoglossal (CN XII)', 'Left Hypoglossal (CN XII)', 'Left Vagus (CN X)'],
      ans: 1,
      exp: 'Unopposed right genioglossus pushes the tongue toward the paralyzed left side ("CN XII licks the lesion").'
    }
  },
];
