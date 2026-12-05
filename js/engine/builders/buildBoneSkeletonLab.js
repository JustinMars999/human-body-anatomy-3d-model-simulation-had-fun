import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';
import { loadZAnatomyBody, buildZAnatomySubset, loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

// Verified exact Z-Anatomy bone whitelists matching dohunjeon51-design/web-anatomy-3d body.glb (CC BY-SA 4.0)
const SKULL_RX =
  /^(Parietal|Frontal|Occipital|Sphenoid|Temporal|Ethmoid|Inferior nasal concha|Lacrimal|Nasal|Vomer|Maxilla|Palatine|Zygomatic|Mandible|Hyoid|Malleus|Incus|Stapes|Upper .*incisor|Lower .*incisor|Upper canine|Lower canine|Upper .*premolar|Lower .*premolar|Upper .*molar|Lower .*molar)/i;

const SPINE_PELVIS_RX =
  /^(Atlas \(C1\)|Axis \(C2\)|Vertebra [CTL]\d+|Sacrum|Coccyx|Hip bone)/i;

const RIBCAGE_RX =
  /^(First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib|^Costal cartilage|^(Manubrium|Body of sternum|Xiphoid process|Clavicle|Scapula)|^Vertebra T\d+/i;

const HAND_BONES_RX =
  /^(Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum)|metacarpal bone|phalanx of .* finger of hand/i;

const FOOT_BONES_RX =
  /^(Talus|Calcaneus|Navicular|Cuboid|Intermediate cuneiform|Lateral cuneiform|Medial cuneiform)|metatarsal bone|phalanx of .* finger of foot|^Sesamoid bones of foot/i;

const LIMB_LONG_RX = /^(Humerus|Radius|Ulna|Femur|Patella|Tibia|Fibula)/i;

const ALL_BONES_RX = new RegExp(
  [
    SKULL_RX.source,
    SPINE_PELVIS_RX.source,
    RIBCAGE_RX.source,
    HAND_BONES_RX.source,
    FOOT_BONES_RX.source,
    LIMB_LONG_RX.source,
  ].join('|'),
  'i'
);

/**
 * REAL Z-Anatomy Medical-Grade 3D Osteology & Bone Microstructure Lab (8 Interactive Modules!):
 *  1) 'full_skeleton'    — All 206 REAL Z-Anatomy CT-derived human bones (hover/click any bone!)
 *  2) 'skull_bones'      — REAL Z-Anatomy 22-bone Cranium, Facial Skeleton, Mandible & Teeth
 *  3) 'spine_pelvis'     — REAL Z-Anatomy Cervical/Thoracic/Lumbar Spine, Sacrum, Coccyx & Pelvic Girdle
 *  4) 'ribcage_shoulder' — REAL Z-Anatomy 12 Rib Pairs, Costal Cartilages, Sternum, Clavicle & Scapula
 *  5) 'hand_bones'       — REAL Z-Anatomy 27-Bone Hand & Wrist (all 8 Carpals, Metacarpals & Phalanges)
 *  6) 'foot_bones'       — REAL Z-Anatomy 26-Bone Foot & Ankle (all 7 Tarsals, Metatarsals & Phalanges)
 *  7) 'long_bone'        — Longitudinal Femur Cutaway (Spongy Bone, Red/Yellow Marrow, Epiphyseal Line)
 *  8) 'osteon'           — Microscopic Cortical Bone Wedge (Osteon, Lamellae, Haversian & Volkmann's Canals)
 */
export function buildBoneSkeletonLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'BoneSkeletonLabRoot';

  const state = {
    subMode: 'full_skeleton',
    showOutline: false,
    loaded: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // Shared High-Realism Osteology Materials
  const makeBoneMat = (hex, rough = 0.48) =>
    new THREE.MeshStandardMaterial({ color: hex, map: textures.bone, roughness: rough, metalness: 0.04 });

  const boneMat = makeBoneMat(0xeee4cc, 0.48);
  const darkBoneMat = makeBoneMat(0xd6c7a9, 0.54);
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.18, metalness: 0.05 });
  const cartMat = new THREE.MeshPhysicalMaterial({ color: 0x9ec5df, roughness: 0.26, metalness: 0.04, clearcoat: 0.15 });
  const spongyMat = new THREE.MeshStandardMaterial({ color: 0xc95b5b, roughness: 0.72 });
  const yellowMarrowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
  const periosteumMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b8, roughness: 0.55, side: THREE.DoubleSide });
  const endosteumMat = new THREE.MeshStandardMaterial({ color: 0xd4c3a3, roughness: 0.6, side: THREE.DoubleSide });
  const artMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });

  // Regional clinical museum osteology palettes (natural realistic bone tones with crisp didactic distinction!)
  const skullPalette = {
    frontal: makeBoneMat(0xf4e1bc, 0.46),
    parietal: makeBoneMat(0xe8dec6, 0.48),
    occipital: makeBoneMat(0xd4e2ec, 0.48),
    temporal: makeBoneMat(0xeccaca, 0.48),
    sphenoid: makeBoneMat(0xdad0f4, 0.48),
    zygomatic: makeBoneMat(0xf3d19a, 0.46),
    maxilla: makeBoneMat(0xcde6f5, 0.46),
    mandible: makeBoneMat(0xefe5ce, 0.46),
  };

  const spinePalette = {
    cervical: makeBoneMat(0xc5ddf5, 0.46),
    thoracic: makeBoneMat(0xf4e1a8, 0.46),
    lumbar: makeBoneMat(0xf3c2ba, 0.46),
    pelvis: makeBoneMat(0xede3cb, 0.48),
  };

  const rayPalette = {
    tarsal: makeBoneMat(0xeee4cc, 0.48),
    meta: makeBoneMat(0xf2c2be, 0.46),
    prox: makeBoneMat(0xf4d59c, 0.46),
    mid: makeBoneMat(0xd6cbf6, 0.46),
    dist: makeBoneMat(0xb6e2f8, 0.46),
  };

  // =========================================================================
  // 6 REAL Z-ANATOMY GROSS OSTEOLOGY GROUPS
  // =========================================================================
  const skelGroup = new THREE.Group();
  const skullDetailGroup = new THREE.Group();
  const spinePelvisGroup = new THREE.Group();
  const ribShoulderGroup = new THREE.Group();
  const handBonesGroup = new THREE.Group();
  const footGroup = new THREE.Group();

  skullDetailGroup.visible = false;
  spinePelvisGroup.visible = false;
  ribShoulderGroup.visible = false;
  handBonesGroup.visible = false;
  footGroup.visible = false;

  root.add(skelGroup, skullDetailGroup, spinePelvisGroup, ribShoulderGroup, handBonesGroup, footGroup);

  // Real NIH Translucent Body Contour for Full Skeleton ('showOutline' toggle)
  const ghostGroup = new THREE.Group();
  ghostGroup.visible = state.showOutline;
  skelGroup.add(ghostGroup);

  // Subtle Studio Loading Ring while Z-Anatomy body.glb (7.87 MB Draco) streams ONCE from jsDelivr
  const loadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.016, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.72 })
  );
  root.add(loadRing);

  // Build all 6 real Z-Anatomy osteology assemblies from the single cached GLB!
  let zLoadStarted = false;
  const ensureZAnatomyLoaded = () => {
    if (zLoadStarted) return;
    zLoadStarted = true;

    loadZAnatomyBody()
      .then((scene) => {
        // 1. FULL REAL 206-BONE Z-ANATOMY SKELETON
        const fullSkel = buildZAnatomySubset(scene, (_raw, clean) => ALL_BONES_RX.test(clean), {
          targetHeight: 2.68,
          targetCenter: [0, 0.04, 0],
          materialFn: (clean) => {
            if (/costal cartilage/i.test(clean)) return cartMat.clone();
            if (/incisor|canine|premolar|molar/i.test(clean)) return toothMat.clone();
            return boneMat.clone();
          },
        });
        skelGroup.add(fullSkel);

        // 2. REAL Z-ANATOMY SKULL (22 Cranial & Facial Bones + Mandible + Teeth!)
        const realSkull = buildZAnatomySubset(scene, (_raw, clean) => SKULL_RX.test(clean), {
          targetHeight: 1.85,
          targetCenter: [0, 0.02, 0],
          materialFn: (clean) => {
            if (/incisor|canine|premolar|molar/i.test(clean)) return toothMat.clone();
            if (/frontal/i.test(clean)) return skullPalette.frontal.clone();
            if (/parietal/i.test(clean)) return skullPalette.parietal.clone();
            if (/occipital/i.test(clean)) return skullPalette.occipital.clone();
            if (/temporal/i.test(clean)) return skullPalette.temporal.clone();
            if (/sphenoid/i.test(clean)) return skullPalette.sphenoid.clone();
            if (/zygomatic|nasal|lacrimal/i.test(clean)) return skullPalette.zygomatic.clone();
            if (/maxilla|palatine/i.test(clean)) return skullPalette.maxilla.clone();
            return skullPalette.mandible.clone();
          },
        });
        skullDetailGroup.add(realSkull);

        // 3. REAL Z-ANATOMY VERTEBRAL COLUMN (C1–C7, T1–T12, L1–L5, Sacrum, Coccyx) & BONY PELVIS!
        const realSpinePelvis = buildZAnatomySubset(scene, (_raw, clean) => SPINE_PELVIS_RX.test(clean), {
          targetHeight: 2.48,
          targetCenter: [0, 0.04, 0],
          materialFn: (clean) => {
            if (/Atlas|Axis|Vertebra C/i.test(clean)) return spinePalette.cervical.clone();
            if (/Vertebra T/i.test(clean)) return spinePalette.thoracic.clone();
            if (/Vertebra L/i.test(clean)) return spinePalette.lumbar.clone();
            return spinePalette.pelvis.clone();
          },
        });
        spinePelvisGroup.add(realSpinePelvis);

        // 4. REAL Z-ANATOMY RIBCAGE, STERNUM, COSTAL CARTILAGES & SHOULDER GIRDLE!
        const realRibs = buildZAnatomySubset(scene, (_raw, clean) => RIBCAGE_RX.test(clean), {
          targetHeight: 2.05,
          targetCenter: [0, 0.06, 0],
          materialFn: (clean) => {
            if (/costal cartilage/i.test(clean)) return cartMat.clone();
            if (/Eleventh rib|Twelfth rib/i.test(clean)) return spinePalette.lumbar.clone();
            if (/Eighth rib|Ninth rib|Tenth rib/i.test(clean)) return spinePalette.thoracic.clone();
            return boneMat.clone();
          },
        });
        ribShoulderGroup.add(realRibs);

        // 5. REAL Z-ANATOMY 27-BONE HAND & WRIST (Single Left Hand rotated upright palm-forward!)
        const realHand = buildZAnatomySubset(scene, (_raw, clean) => HAND_BONES_RX.test(clean), {
          targetHeight: 2.15,
          targetCenter: [0, 0.04, 0],
          rotateZ: Math.PI, // upright fingers pointing +Y, palm facing forward!
          rotateY: Math.PI * 0.12,
          sideFilter: 'left',
          materialFn: (clean) => {
            if (/metacarpal/i.test(clean)) return rayPalette.meta.clone();
            if (/Proximal phalanx/i.test(clean)) return rayPalette.prox.clone();
            if (/Middle phalanx/i.test(clean)) return rayPalette.mid.clone();
            if (/Distal phalanx/i.test(clean)) return rayPalette.dist.clone();
            if (/Scaphoid|Lunate/i.test(clean)) return skullPalette.frontal.clone();
            if (/Trapezium|Trapezoid/i.test(clean)) return skullPalette.maxilla.clone();
            if (/Capitate|Hamate/i.test(clean)) return skullPalette.sphenoid.clone();
            return boneMat.clone();
          },
        });
        handBonesGroup.add(realHand);

        // 6. REAL Z-ANATOMY 26-BONE FOOT & ANKLE (Single Left Foot tilted to showcase Dorsal & Arch Osteology!)
        const realFoot = buildZAnatomySubset(scene, (_raw, clean) => FOOT_BONES_RX.test(clean), {
          targetHeight: 2.15,
          targetCenter: [0, -0.02, 0],
          rotateX: Math.PI * 0.28,
          rotateY: -Math.PI * 0.22,
          sideFilter: 'left',
          materialFn: (clean) => {
            if (/metatarsal/i.test(clean)) return rayPalette.meta.clone();
            if (/Proximal phalanx/i.test(clean)) return rayPalette.prox.clone();
            if (/Middle phalanx/i.test(clean)) return rayPalette.mid.clone();
            if (/Distal phalanx/i.test(clean)) return rayPalette.dist.clone();
            if (/Talus/i.test(clean)) return darkBoneMat.clone();
            return rayPalette.tarsal.clone();
          },
        });
        footGroup.add(realFoot);

        loadRing.visible = false;
        state.loaded = true;
      })
      .catch(() => {
        loadRing.visible = false;
      });

    // Also stream real NIH translucent skin contour for the optional Body Outline toggle
    loadNihAlignedOrgan({
      url: NIH_ORGANS.skin_shell.url,
      tr: NIH_ORGANS.skin_shell.tr,
      dim: NIH_ORGANS.skin_shell.dim,
      name: 'Body Surface Contour',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0x94a3b8,
          roughness: 0.45,
          transparent: true,
          opacity: 0.11,
          depthWrite: false,
        }),
    })
      .then((skinModel) => {
        const box = new THREE.Box3().setFromObject(skinModel);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const sc = 2.86 / Math.max(size.y, 0.001);
        skinModel.scale.multiplyScalar(sc);
        skinModel.position.sub(center.multiplyScalar(sc));
        skinModel.position.y += 0.04;
        ghostGroup.add(skinModel);
      })
      .catch(() => {});
  };

  // === CLICKABLE 3D OSTEOLOGY PINS FOR ALL 6 REAL Z-ANATOMY VIEWS ===
  // 1. Full Skeleton Pins
  addPin(skelGroup, 'Skull (Cranium · Zygomatic · Mandible)', [-0.26, 1.32, 0.1], '#d97706', '22 real CT-derived bones: 8 Cranial + 14 Facial. Click any individual bone directly to inspect it!');
  addPin(skelGroup, 'Clavicle & Scapula (Shoulder Girdle)', [0.38, 0.96, 0.06], '#0284c7', 'Clavicle (#1 fractured bone in humans!) links Sternum to the posterior triangular Scapula.');
  addPin(skelGroup, 'Sternum, 12 Ribs & Costal Cartilage', [-0.32, 0.74, 0.16], '#0ea5e9', 'Ribs 1–7 = True; Ribs 8–10 = False; Ribs 11–12 = Floating ribs protecting heart & lungs.');
  addPin(skelGroup, 'Vertebral Column (C7 · T12 · L5 · Sacrum)', [-0.04, 0.42, -0.16], '#eab308', 'Mnemonic: "Breakfast at 7 (C), Lunch at 12 (T), Dinner at 5 (L)" + fused Sacrum & Coccyx.');
  addPin(skelGroup, 'Humerus, Radius, Ulna & Hand', [0.52, 0.44, 0.04], '#d97706', 'Humerus forms shoulder & elbow; Radius sits laterally (thumb side — Colles\' fracture!) while Ulna sits medially.');
  addPin(skelGroup, 'Pelvic Girdle (Ilium · Ischium · Pubis)', [-0.32, 0.04, 0.12], '#b45309', 'Paired os coxae forming the pelvic bowl & acetabulum hip socket — wider subpubic angle in females for childbirth.');
  addPin(skelGroup, 'Femur (Trochanter · Shaft) & Patella', [0.32, -0.42, 0.08], '#dc2626', 'Longest, heaviest, strongest bone in the body; Greater Trochanter anchors gluteal abductors; Patella boosts quadriceps leverage.');
  addPin(skelGroup, 'Tibia, Fibula & 26 Foot Bones', [-0.30, -1.04, 0.08], '#64748b', 'Tibia bears ~88% of body weight; switch to "🦶 Foot Bones (26)" to study every tarsal, metatarsal & phalanx!');

  // 2. Real Z-Anatomy Skull Pins
  addPin(skullDetailGroup, 'Frontal Bone (Forehead)', [-0.48, 0.72, 0.46], '#d97706', 'Forms forehead, superior orbital rims & houses the Frontal Sinus.');
  addPin(skullDetailGroup, 'Parietal Bone (Vault & Sutures)', [0.58, 0.74, -0.12], '#94a3b8', 'Paired vault bones joined along the Sagittal Suture and to the Frontal bone at the Coronal Suture.');
  addPin(skullDetailGroup, 'Occipital Bone & Foramen Magnum', [0.12, 0.04, -0.82], '#0284c7', 'Posterior skull base containing the Foramen Magnum where the Brainstem becomes the Spinal Cord!');
  addPin(skullDetailGroup, 'Temporal Bone & Pterion (MMA)', [0.76, -0.06, -0.18], '#ec4899', 'Houses Middle & Inner Ear; Pterion overlies the Middle Meningeal Artery — epidural hematoma danger!');
  addPin(skullDetailGroup, 'Sphenoid Bone (Greater Wing)', [-0.72, 0.10, 0.24], '#7c3aed', 'Butterfly-shaped keystone bone articulating with ALL cranial bones & housing the Pituitary (Sella Turcica)!');
  addPin(skullDetailGroup, 'Nasal & Zygomatic Bones', [-0.64, -0.14, 0.58], '#f59e0b', 'Nasal bones (#1 fractured facial bone!) & Zygomatic arches forming cheeks and lateral orbital rim.');
  addPin(skullDetailGroup, 'Maxilla (Upper Jaw & Teeth)', [0.52, -0.34, 0.56], '#0ea5e9', 'Fused paired upper jaw holding upper teeth, forming hard palate & housing the Maxillary Sinus.');
  addPin(skullDetailGroup, 'Mandible (Lower Jaw — TMJ)', [-0.52, -0.74, 0.54], '#b45309', 'Only movable skull bone; articulates at the Temporomandibular Joint (TMJ) for chewing & speech.');

  // 3. Real Z-Anatomy Spine & Pelvis Pins
  addPin(spinePelvisGroup, 'C1 Atlas, C2 Axis & Cervical (7 — Blue)', [-0.36, 1.06, 0.10], '#0284c7', 'C1 Atlas holds skull ("Yes" nod); C2 Axis has Dens pivot ("No" shake); C3–C5 = Phrenic Nerve!');
  addPin(spinePelvisGroup, 'Thoracic Vertebrae (T1–T12 — Gold)', [0.38, 0.44, 0.10], '#d97706', '12 thoracic vertebrae with costal facets articulating with all 12 pairs of ribs.');
  addPin(spinePelvisGroup, 'Lumbar Vertebrae (L1–L5 — Coral)', [-0.38, -0.16, 0.12], '#dc2626', '5 massive weight-bearing vertebrae; Lumbar Puncture is performed safely at L3–L4 or L4–L5 (Tuffier\'s line)!');
  addPin(spinePelvisGroup, 'Sacrum (5 Fused) & Coccyx', [0.38, -0.52, -0.12], '#b45309', 'Triangular wedge anchoring spine to pelvic girdle via Sacroiliac joints; Coccyx = fused tailbone.');
  addPin(spinePelvisGroup, 'Ilium (Iliac Crest & ASIS)', [-0.62, -0.52, 0.12], '#94a3b8', 'Flared hipbone wing; Iliac Crest marks the L4 level; ASIS anchors the Inguinal Ligament.');
  addPin(spinePelvisGroup, 'Acetabulum (Hip Socket) & Ischium', [0.58, -0.84, 0.12], '#0ea5e9', 'Deep cup where Ilium, Ischium & Pubis fuse to grip the Femoral Head; Ischial Tuberosity = sitting bone!');
  addPin(spinePelvisGroup, 'Pubis & Pubic Symphysis', [-0.14, -1.04, 0.22], '#0284c7', 'Anterior fibrocartilage joint uniting left & right pubic bones (widens slightly during childbirth!).');

  // 4. Real Z-Anatomy Ribcage & Shoulder Pins
  addPin(ribShoulderGroup, 'Clavicle (Collarbone — #1 Fractured)', [0.62, 0.86, 0.24], '#d97706', 'S-shaped strut connecting Sternum to Acromion of Scapula; most commonly broken bone in humans!');
  addPin(ribShoulderGroup, 'Scapula (Shoulder Blade — Posterior)', [-0.68, 0.62, -0.42], '#94a3b8', 'Triangular flat bone gliding across posterior ribs 2–7 with Glenoid socket for the Humerus.');
  addPin(ribShoulderGroup, 'Manubrium, Body & Xiphoid (Sternum)', [0.02, 0.42, 0.48], '#0284c7', 'Breastbone: Sternal Angle (Manubriosternal joint at Rib 2 / T4–T5) is the #1 chest landmark!');
  addPin(ribShoulderGroup, 'True Ribs (1–7) & Costal Cartilage', [-0.74, 0.22, 0.24], '#0ea5e9', 'Ribs 1–7 attach directly to the Sternum via flexible hyaline Costal Cartilage.');
  addPin(ribShoulderGroup, 'False Ribs (8–10 — Costal Margin)', [0.72, -0.24, 0.22], '#eab308', 'Ribs 8–10 attach indirectly upward into the 7th costal cartilage forming the inferior costal arch.');
  addPin(ribShoulderGroup, 'Floating Ribs (11–12 — Coral)', [-0.58, -0.66, -0.06], '#dc2626', 'Ribs 11–12 have NO anterior sternal attachment — they protect the posterior Kidneys & Spleen!');

  // 5. Real Z-Anatomy 27-Bone Hand Pins
  addPin(handBonesGroup, 'Scaphoid & Lunate (Proximal Carpals)', [0.46, -0.78, 0.14], '#eab308', 'Scaphoid = #1 fractured carpal (anatomical snuffbox tenderness, AVN risk!); Lunate = #1 dislocated carpal!');
  addPin(handBonesGroup, 'Triquetrum & Pisiform', [-0.46, -0.78, 0.14], '#64748b', 'Medial proximal wrist bones; Pisiform is a pea-shaped sesamoid bone inside the FCU tendon.');
  addPin(handBonesGroup, 'Trapezium & Trapezoid', [0.54, -0.52, 0.14], '#0284c7', 'Trapezium forms the saddle joint at the base of the Thumb; Trapezoid supports the Index finger.');
  addPin(handBonesGroup, 'Capitate & Hamate (Distal Carpals)', [-0.48, -0.50, 0.14], '#7c3aed', 'Capitate = largest central carpal; Hamate has a bony hook protecting the Ulnar Nerve in Guyon\'s canal.');
  addPin(handBonesGroup, '5 Metacarpal Bones (Palm — Coral)', [-0.52, -0.06, 0.14], '#ec4899', '5 palm bones; 5th Metacarpal neck break = classic "Boxer\'s Fracture"!');
  addPin(handBonesGroup, 'Proximal Phalanges (Amber)', [0.48, 0.42, 0.14], '#d97706', '5 proximal finger bones articulating at the MCP knuckles.');
  addPin(handBonesGroup, 'Middle Phalanges (Lavender — 2–5)', [-0.48, 0.72, 0.14], '#7c3aed', 'Present only in Index, Middle, Ring & Pinky fingers (Thumb has ONLY 2 phalanges!).');
  addPin(handBonesGroup, 'Distal Phalanges (Teal — Fingertips)', [0.22, 1.04, 0.14], '#0284c7', '5 terminal fingertip bones supporting fingernails & tactile pads.');

  // 6. Real Z-Anatomy 26-Bone Foot Pins
  addPin(footGroup, 'Calcaneus (Heel Bone)', [-0.52, 0.46, -0.28], '#b45309', 'Largest tarsal bone forming the heel & lever arm for the Achilles Tendon (fractures after falls from height!).');
  addPin(footGroup, 'Talus (Anklebone)', [-0.18, 0.68, -0.08], '#d97706', 'Articulates with Tibia & Fibula malleoli; has NO muscle attachments & tenuous blood supply (AVN risk!).');
  addPin(footGroup, 'Navicular & Cuboid (Midfoot)', [0.38, 0.30, 0.12], '#94a3b8', 'Navicular = medial arch keystone (Tibialis Posterior); Cuboid = lateral column spacer.');
  addPin(footGroup, '3 Cuneiforms (Medial · Interm. · Lateral)', [-0.46, 0.08, 0.14], '#b45309', 'Three wedge-shaped tarsals forming the transverse arch & Lisfranc tarsometatarsal joint line.');
  addPin(footGroup, '5 Metatarsals (Coral — 5th = Jones Fx)', [0.48, -0.24, 0.18], '#ec4899', '5 forefoot bones (1st = thickest for push-off; 5th base = classic Jones fracture!).');
  addPin(footGroup, 'Proximal · Middle · Distal Phalanges', [0.38, -0.78, 0.24], '#0284c7', '14 toe phalanges (Big Toe / Hallux has 2 phalanges; toes 2–5 have 3 phalanges each).');

  // =========================================================================
  // SUB-MODE 7: LONG BONE LONGITUDINAL CUTAWAY (FEMUR MARROW & GROWTH PLATE!)
  // =========================================================================
  const longBoneGroup = new THREE.Group();
  longBoneGroup.visible = false;
  root.add(longBoneGroup);

  const shaftOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 1.55, 28, 1, false, Math.PI * 0.45, Math.PI * 1.15),
    boneMat
  );
  shaftOuter.position.set(0, -0.05, 0);

  const endosteumTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.132, 1.50, 24, 1, true, Math.PI * 0.45, Math.PI * 1.15),
    endosteumMat
  );
  endosteumTube.position.set(0, -0.05, 0.005);

  [-1, 1].forEach((s) => {
    const cutWall = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.52, 0.025), darkBoneMat);
    cutWall.position.set(s * 0.155, -0.05, 0.04);
    longBoneGroup.add(cutWall);
  });

  const lowerIntact = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.24, 0.65, 28), boneMat);
  lowerIntact.position.set(0, -0.62, 0);

  const perioFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.34), periosteumMat);
  perioFlap.position.set(-0.18, -0.32, 0.16);
  perioFlap.rotation.y = -0.58;
  perioFlap.rotation.z = 0.22;

  const nutrientArt = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, -0.78, 0.20),
        new THREE.Vector3(-0.18, -0.52, 0.21),
        new THREE.Vector3(-0.04, -0.32, 0.16),
        new THREE.Vector3(0.02, -0.06, 0.08),
      ]),
      24,
      0.018,
      8,
      false
    ),
    artMat
  );

  const yellowMarrow = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.34, 20), yellowMarrowMat);
  yellowMarrow.position.set(0, -0.22, 0.02);

  const proxOuter = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18, Math.PI * 0.5, Math.PI), boneMat);
  proxOuter.scale.set(1.25, 1.05, 0.85);
  proxOuter.position.set(0.14, 0.94, 0);

  const femHeadBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), boneMat);
  femHeadBall.position.set(0.36, 1.12, 0);
  const proxCart = new THREE.Mesh(new THREE.SphereGeometry(0.248, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), cartMat);
  proxCart.position.set(0.36, 1.12, 0);
  proxCart.rotation.z = -0.62;

  const spongyFill = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), spongyMat);
  spongyFill.scale.set(1.28, 1.02, 0.36);
  spongyFill.position.set(0.08, 0.94, 0.02);
  for (let i = 0; i < 24; i++) {
    const pore = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), boneMat);
    const a = (i / 24) * Math.PI * 2;
    const rr = 0.06 + (i % 4) * 0.045;
    pore.position.set(0.08 + Math.cos(a) * rr * 1.2, 0.94 + Math.sin(a) * rr * 0.9, 0.11);
    longBoneGroup.add(pore);
  }

  const epiphysealLine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.14), cartMat);
  epiphysealLine.position.set(0.02, 0.72, 0.06);
  epiphysealLine.rotation.z = -0.14;

  const condL = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), boneMat);
  condL.scale.set(0.95, 1.1, 0.9);
  condL.position.set(-0.15, -1.04, 0);
  const condR = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), boneMat);
  condR.scale.set(0.95, 1.1, 0.9);
  condR.position.set(0.15, -1.04, 0);
  const distCart = new THREE.Mesh(new THREE.SphereGeometry(0.29, 22, 14, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), cartMat);
  distCart.scale.set(1.25, 0.85, 0.85);
  distCart.position.set(0, -1.02, 0);

  longBoneGroup.add(
    shaftOuter, endosteumTube, lowerIntact, perioFlap, nutrientArt, yellowMarrow,
    proxOuter, femHeadBall, proxCart, spongyFill, epiphysealLine, condL, condR, distCart
  );

  addPin(longBoneGroup, 'Articular Cartilage (Hyaline)', [0.58, 1.24, 0.1], '#0284c7', 'Smooth friction-free hyaline cartilage capping joint surfaces; wears down in Osteoarthritis!');
  addPin(longBoneGroup, 'Spongy Bone & Red Bone Marrow', [0.32, 0.96, 0.16], '#dc2626', 'Porous trabecular bone network housing Red Bone Marrow — site of hematopoiesis (RBC, WBC & platelet production!).');
  addPin(longBoneGroup, 'Epiphyseal Line (Growth Plate)', [-0.30, 0.74, 0.14], '#0ea5e9', 'Cartilaginous epiphyseal plate drives lengthwise bone growth in childhood & fuses into the bony epiphyseal line in adulthood.');
  addPin(longBoneGroup, 'Compact Bone & Endosteum', [0.28, 0.24, 0.12], '#b45309', 'Dense outer cortical bone shaft (Diaphysis) resisting bending/weight; Endosteum lines the inner canal for bone remodeling.');
  addPin(longBoneGroup, 'Medullary Cavity & Yellow Marrow', [0.22, -0.22, 0.14], '#eab308', 'Hollow central shaft filled with adipose Yellow Bone Marrow (energy reserve; can reconvert to red marrow in severe anemia!).');
  addPin(longBoneGroup, 'Periosteum & Nutrient Artery', [-0.34, -0.44, 0.24], '#e11d48', 'Tough pain-sensitive outer fibrous membrane supplying osteogenic cells & blood via the Nutrient Artery for fracture healing!');
  addPin(longBoneGroup, 'Distal Epiphysis (Knee Condyles)', [0.32, -1.16, 0.12], '#0284c7', 'Flared distal femoral condyles coated in articular cartilage forming the upper knee joint.');

  // =========================================================================
  // SUB-MODE 8: MICROSCOPIC COMPACT & SPONGY BONE (OSTEON / HAVERSIAN!)
  // =========================================================================
  const osteonGroup = new THREE.Group();
  osteonGroup.visible = false;
  root.add(osteonGroup);

  const outerCortical = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 0.98, 1.28, 36, 1, false, Math.PI * 0.45, Math.PI * 1.55),
    boneMat
  );
  outerCortical.position.set(0, -0.1, 0);
  osteonGroup.add(outerCortical);

  const cutFaceMat = new THREE.MeshStandardMaterial({ color: 0xe7d9be, map: textures.bone, roughness: 0.52, side: THREE.DoubleSide });
  const faceL = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.26), cutFaceMat);
  faceL.position.set(-0.08, -0.1, 0.65);
  faceL.rotation.y = Math.PI * 0.05;
  const faceR = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.26), cutFaceMat);
  faceR.position.set(0.62, -0.1, 0.08);
  faceR.rotation.y = Math.PI * 0.5;
  osteonGroup.add(faceL, faceR);

  const spongyCore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 1.24, 20), spongyMat);
  spongyCore.position.set(0, -0.1, 0);
  osteonGroup.add(spongyCore);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const y = -0.62 + (i % 7) * 0.19;
    const strut = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.16, 4, 6), darkBoneMat);
    strut.position.set(Math.cos(a) * 0.34, y, Math.sin(a) * 0.34);
    strut.rotation.set(a, y, a * 0.7);
    osteonGroup.add(strut);
  }

  const ostRingAngles = [0.2, 0.72, 1.24, 1.76, 2.28, 3.3, 3.85, 4.4, 4.95, 5.5];
  ostRingAngles.forEach((ang) => {
    const ox = Math.cos(ang) * 0.72;
    const oz = Math.sin(ang) * 0.72;
    [0.14, 0.095, 0.05].forEach((r) => {
      const lam = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 20), darkBoneMat);
      lam.rotation.x = Math.PI / 2;
      lam.position.set(ox, 0.545, oz);
      osteonGroup.add(lam);
    });
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), artMat);
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(ox, 0.548, oz);
    osteonGroup.add(dot);
  });

  const heroOsteon = new THREE.Group();
  heroOsteon.position.set(-0.56, 0.56, 0.42);
  const ostOuterCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.68, 24), boneMat);
  ostOuterCyl.position.y = 0.24;
  const ostMidCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.80, 22), darkBoneMat);
  ostMidCyl.position.y = 0.34;
  const ostInnerCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.90, 20), boneMat);
  ostInnerCyl.position.y = 0.42;

  const havArt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.02, 10), artMat);
  havArt.position.set(-0.024, 0.46, 0);
  const havVein = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.02, 10), veinMat);
  havVein.position.set(0.024, 0.46, 0);

  const osteocyteMat = new THREE.MeshBasicMaterial({ color: 0x3b0764 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const oc = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), osteocyteMat);
    oc.position.set(Math.cos(a) * 0.175, 0.59, Math.sin(a) * 0.175);
    heroOsteon.add(oc);
  }
  heroOsteon.add(ostOuterCyl, ostMidCyl, ostInnerCyl, havArt, havVein);
  osteonGroup.add(heroOsteon);

  const canalV1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 10), artMat);
  canalV1.position.set(0.64, -0.1, 0.22);
  const canalV2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.12, 10), artMat);
  canalV2.position.set(0.64, -0.1, -0.14);
  const volk1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 10), artMat);
  volk1.rotation.x = Math.PI / 2;
  volk1.position.set(0.64, -0.16, 0.04);
  const volk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 10), artMat);
  volk2.rotation.z = Math.PI / 2;
  volk2.position.set(-0.34, -0.24, 0.68);
  osteonGroup.add(canalV1, canalV2, volk1, volk2);

  const periostOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.045, 1.005, 0.92, 20, 1, true, Math.PI * 0.72, Math.PI * 0.34),
    periosteumMat
  );
  periostOuter.position.set(-0.08, -0.24, 0.04);
  const periArt = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.76, -0.68, 0.68),
        new THREE.Vector3(-0.72, -0.22, 0.72),
        new THREE.Vector3(-0.52, 0.16, 0.82),
      ]),
      18,
      0.024,
      8,
      false
    ),
    artMat
  );
  osteonGroup.add(periostOuter, periArt);

  addPin(osteonGroup, 'Osteon (Haversian System)', [-0.72, 1.14, 0.46], '#d97706', 'Basic structural cylinder of compact bone: concentric rings (Lamellae) around a central blood-vessel canal.');
  addPin(osteonGroup, 'Lamellae, Osteocytes & Canaliculi', [-0.94, 0.78, 0.42], '#7c3aed', 'Osteocytes live inside tiny lacunae between Lamellae rings and share nutrients through microscopic Canaliculi channels!');
  addPin(osteonGroup, 'Haversian (Central) Canal', [-0.28, 1.04, 0.44], '#dc2626', 'Vertical tunnel running up the center of every Osteon containing an arteriole, venule & nerve fibers.');
  addPin(osteonGroup, 'Spongy (Trabecular) Bone', [0.22, 0.58, 0.05], '#e11d48', 'Lightweight honeycombed inner lattice aligned along stress lines; absorbs shock & houses Red Bone Marrow.');
  addPin(osteonGroup, 'Volkmann\'s (Perforating) Canal', [0.74, -0.18, 0.12], '#dc2626', 'Horizontal cross-tunnels connecting neighboring Haversian Canals to the outer Periosteum blood supply.');
  addPin(osteonGroup, 'Periosteum (Outer Membrane)', [-0.96, -0.22, 0.64], '#b45309', 'Fibrous vascular outer covering anchoring tendons (Sharpey\'s fibers) & supplying osteoblasts for bone repair.');

  const getCameraForSubMode = (sub, view = 'anterior') => {
    if (sub === 'full_skeleton') {
      if (view === 'posterior') return { pos: [-0.25, 0.12, -4.45], target: [-0.12, 0.04, 0] };
      if (view === 'lateral') return { pos: [4.35, 0.12, 0.35], target: [0.0, 0.04, 0.15] };
      return { pos: [0.22, 0.12, 4.45], target: [0.12, 0.04, 0] };
    }
    if (sub === 'skull_bones') {
      return { pos: [0.35, 0.12, 3.45], target: [0.12, 0.02, 0] };
    }
    if (sub === 'spine_pelvis') {
      return { pos: [0.38, 0.12, 4.25], target: [0.14, 0.04, 0] };
    }
    if (sub === 'ribcage_shoulder') {
      return { pos: [0.42, 0.18, 3.85], target: [0.16, 0.06, 0] };
    }
    if (sub === 'hand_bones') {
      return { pos: [0.32, 0.06, 3.75], target: [0.14, 0.04, 0] };
    }
    if (sub === 'foot_bones') {
      return { pos: [0.38, 0.24, 3.75], target: [0.12, -0.02, 0] };
    }
    if (sub === 'long_bone') {
      return { pos: [0.48, 0.08, 4.15], target: [0.42, 0.02, 0] };
    }
    return { pos: [0.78, 1.18, 4.35], target: [0.36, 0.34, 0] };
  };

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      skelGroup.visible = state.subMode === 'full_skeleton';
      skullDetailGroup.visible = state.subMode === 'skull_bones';
      spinePelvisGroup.visible = state.subMode === 'spine_pelvis';
      ribShoulderGroup.visible = state.subMode === 'ribcage_shoulder';
      handBonesGroup.visible = state.subMode === 'hand_bones';
      footGroup.visible = state.subMode === 'foot_bones';
      longBoneGroup.visible = state.subMode === 'long_bone';
      osteonGroup.visible = state.subMode === 'osteon';
    }
    if (typeof params.showOutline === 'boolean') {
      state.showOutline = params.showOutline;
      ghostGroup.visible = state.showOutline;
    }
  };

  const update = (time) => {
    if (root.visible && !zLoadStarted) {
      ensureZAnatomyLoaded();
    }
    if (loadRing.visible) {
      loadRing.rotation.z = time * 2.4;
    }
    if (osteonGroup.visible) {
      heroOsteon.position.y = 0.54 + Math.sin(time * 1.4) * 0.045;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, showOutline: state.showOutline, loaded: state.loaded });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    getCameraForSubMode,
    get defaultCamera() {
      return getCameraForSubMode(state.subMode);
    },
  };
}
