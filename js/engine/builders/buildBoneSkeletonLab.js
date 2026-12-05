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
    cutaway: true,
    loaded: false,
  };

  // Procedural high-detail Lamellar Osteon & Spongy Trabecular Bone Textures (0 KB disk!)
  function makeTrabecularTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, 256, 256);
    // Bone trabeculae honeycomb struts over deep vascular red marrow
    ctx.strokeStyle = '#efe3c6';
    for (let i = 0; i < 160; i++) {
      ctx.lineWidth = 2 + Math.random() * 3.5;
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 6 + Math.random() * 14;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = Math.random() > 0.35 ? 'rgba(136,19,55,0.78)' : 'rgba(220,38,38,0.65)';
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeLamellaeTexture(angleDeg = 35) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efe4c8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.strokeStyle = 'rgba(161, 134, 94, 0.38)';
    ctx.lineWidth = 2;
    for (let y = -220; y <= 220; y += 7) {
      ctx.beginPath();
      ctx.moveTo(-220, y);
      ctx.lineTo(220, y);
      ctx.stroke();
    }
    ctx.restore();
    // Tiny dark lacunae & radiating canaliculi specks
    for (let i = 0; i < 65; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      ctx.fillStyle = 'rgba(88, 28, 135, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, 3.2, 1.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  const trabecularTex = makeTrabecularTexture();
  const lamellaTexA = makeLamellaeTexture(32);
  const lamellaTexB = makeLamellaeTexture(-32);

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
  const spongyMat = new THREE.MeshStandardMaterial({ color: 0xd96b6b, map: trabecularTex, roughness: 0.72, side: THREE.DoubleSide });
  const yellowMarrowMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.36, clearcoat: 0.18 });
  const periosteumMat = new THREE.MeshStandardMaterial({ color: 0xe6d3b8, map: textures.bone, roughness: 0.58, side: THREE.DoubleSide });
  const endosteumMat = new THREE.MeshStandardMaterial({ color: 0xd6c4a4, roughness: 0.56, side: THREE.DoubleSide });
  const artMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.28 });
  const nerveMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x422006, roughness: 0.32 });
  const lamellaMatA = new THREE.MeshStandardMaterial({ color: 0xf1e6cc, map: lamellaTexA, roughness: 0.44, side: THREE.DoubleSide });
  const lamellaMatB = new THREE.MeshStandardMaterial({ color: 0xdfd0ae, map: lamellaTexB, roughness: 0.48, side: THREE.DoubleSide });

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

        // 7. REAL Z-ANATOMY FEMUR FOR LONGITUDINAL CUTAWAY (Clipped coronally to reveal internal marrow!)
        const realFemur = buildZAnatomySubset(scene, (_raw, clean) => /^Femur/i.test(clean), {
          targetHeight: 2.38,
          targetCenter: [0, 0.0, 0],
          sideFilter: 'left',
          materialFn: () => {
            const fm = boneMat.clone();
            fm.side = THREE.DoubleSide;
            fm.clippingPlanes = state.cutaway ? [femurClipPlane] : [];
            femurRealMats.push(fm);
            return fm;
          },
        });
        if (realFemur.userData.meshCount > 0) {
          realFemur.traverse((ch) => {
            if (ch.isMesh) ch.userData.anatomyLabel = 'Femur — Compact Cortical Bone (Real Z-Anatomy CT)';
          });
          longBoneRealHolder.add(realFemur);
          longBoneFallbackShell.visible = false;
        }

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
  addPin(skullDetailGroup, 'Occipital Bone & Foramen Magnum', [0.64, -0.44, -0.78], '#0284c7', 'Posterior skull base containing the Foramen Magnum where the Brainstem becomes the Spinal Cord!');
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

  // 5. Real Z-Anatomy 27-Bone Hand Pins (Thumb/Radial on -X, Pinky/Ulnar on +X — 100% anatomically accurate!)
  addPin(handBonesGroup, 'Scaphoid & Lunate (Radial Proximal)', [-0.46, -0.82, 0.14], '#eab308', 'Scaphoid (thumb side!) = #1 fractured carpal (anatomical snuffbox tenderness, AVN risk!); Lunate = #1 dislocated carpal!');
  addPin(handBonesGroup, 'Triquetrum & Pisiform (Ulnar Proximal)', [0.48, -0.80, 0.14], '#64748b', 'Medial (pinky-side) proximal wrist bones; Pisiform is a pea-shaped sesamoid bone inside the FCU tendon.');
  addPin(handBonesGroup, 'Trapezium & Trapezoid (Thumb Base)', [-0.56, -0.52, 0.14], '#0284c7', 'Trapezium forms the saddle joint directly under the Thumb (1st Metacarpal); Trapezoid supports the Index finger.');
  addPin(handBonesGroup, 'Capitate & Hamate (Ulnar Distal)', [0.50, -0.50, 0.14], '#7c3aed', 'Capitate = largest central carpal; Hamate sits on the pinky side with a bony hook protecting the Ulnar Nerve in Guyon\'s canal.');
  addPin(handBonesGroup, '5 Metacarpal Bones (Palm — Coral)', [0.52, -0.06, 0.14], '#ec4899', '5 palm bones; 5th Metacarpal (pinky side) neck break = classic "Boxer\'s Fracture"!');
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
  // SUB-MODE 7: REAL Z-ANATOMY LONG BONE LONGITUDINAL CUTAWAY (FEMUR MARROW & GROWTH PLATE!)
  // Streams real Z-Anatomy Left Femur sliced coronally to reveal trabecular spongy bone,
  // red & yellow bone marrow, epiphyseal growth line, endosteum, periosteum & nutrient vessels!
  // =========================================================================
  const longBoneGroup = new THREE.Group();
  longBoneGroup.visible = false;
  root.add(longBoneGroup);

  const femurClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.018);
  const femurRealMats = [];
  const longBoneRealHolder = new THREE.Group();
  const longBoneInterior = new THREE.Group();
  const longBoneFallbackShell = new THREE.Group();
  longBoneGroup.add(longBoneRealHolder, longBoneInterior, longBoneFallbackShell);

  // Clean fallback silhouette while Z-Anatomy streams (hidden automatically once real Femur loads)
  const fbShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 1.85, 24, 1, false, Math.PI * 0.5, Math.PI),
    boneMat
  );
  longBoneFallbackShell.add(fbShaft);

  // 1. Proximal Epiphysis Interior (Left Femur: Head medially at -X, Greater Trochanter laterally at +X!)
  const proxSpongyHead = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 16), spongyMat);
  proxSpongyHead.scale.set(1.05, 0.96, 0.32);
  proxSpongyHead.position.set(-0.22, 1.07, 0.005);
  proxSpongyHead.userData.anatomyLabel = 'Femoral Head — Spongy Bone & Red Marrow';

  const proxSpongyNeck = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.26, 8, 14), spongyMat);
  proxSpongyNeck.position.set(-0.04, 0.95, 0.005);
  proxSpongyNeck.rotation.z = 0.88;
  proxSpongyNeck.scale.set(1.0, 1.0, 0.38);
  proxSpongyNeck.userData.anatomyLabel = 'Femoral Neck & Greater Trochanter — Trabecular Stress Arcs';

  const proxTrochSpongy = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), spongyMat);
  proxTrochSpongy.scale.set(0.92, 1.18, 0.34);
  proxTrochSpongy.position.set(0.11, 0.94, 0.005);
  proxTrochSpongy.userData.anatomyLabel = 'Greater Trochanter — Red Bone Marrow';

  // Delicate 3D Trabecular Compression & Tension Stress Arcs inside Proximal Femur!
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = 0.045 + (i % 3) * 0.042;
    const trab = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.055, 4, 6), boneMat);
    trab.position.set(-0.20 + Math.cos(a) * rr, 1.06 + Math.sin(a) * rr, 0.025);
    trab.rotation.z = a + 0.5;
    longBoneInterior.add(trab);
  }

  // Hyaline Articular Cartilage cap over Femoral Head & Distal Condyles
  const proxCart = new THREE.Mesh(new THREE.SphereGeometry(0.185, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), cartMat);
  proxCart.position.set(-0.23, 1.09, -0.01);
  proxCart.rotation.z = 0.72;
  proxCart.userData.anatomyLabel = 'Hyaline Articular Cartilage (Hip Joint Surface)';

  // Organic undulating Proximal Epiphyseal Line (Physeal Scar)
  const epiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 1.02, 0.028),
    new THREE.Vector3(-0.22, 1.05, 0.032),
    new THREE.Vector3(-0.11, 0.98, 0.028),
  ]);
  const epiphysealLine = new THREE.Mesh(new THREE.TubeGeometry(epiCurve, 18, 0.012, 8, false), cartMat);
  epiphysealLine.userData.anatomyLabel = 'Epiphyseal Line (Fused Childhood Growth Plate)';

  // 2. Diaphysis Medullary Canal, Endosteum Lining & Lobulated Adipose Yellow Bone Marrow!
  const canalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 0.82, -0.01),
    new THREE.Vector3(0.03, 0.25, -0.005),
    new THREE.Vector3(0.00, -0.35, -0.005),
    new THREE.Vector3(-0.02, -0.96, -0.01),
  ]);
  const endosteumCanal = new THREE.Mesh(new THREE.TubeGeometry(canalCurve, 28, 0.062, 14, false), endosteumMat);
  endosteumCanal.scale.set(1.0, 1.0, 0.42);
  endosteumCanal.userData.anatomyLabel = 'Endosteum (Inner Osteogenic Membrane Lining Medullary Cavity)';

  // Glistening Yellow Bone Marrow Adipose Lobules packed inside Medullary Cavity
  for (let i = 0; i < 26; i++) {
    const t = 0.14 + (i / 25) * 0.72;
    const p = canalCurve.getPointAt(t);
    const lob = new THREE.Mesh(new THREE.SphereGeometry(0.036 + (i % 3) * 0.008, 12, 10), yellowMarrowMat);
    lob.scale.set(1.05, 1.25, 0.55);
    lob.position.set(p.x + ((i % 2 === 0 ? 1 : -1) * 0.022), p.y, 0.018 + (i % 3) * 0.004);
    lob.userData.anatomyLabel = 'Yellow Bone Marrow (Adipose Reserve inside Medullary Cavity)';
    longBoneInterior.add(lob);
  }

  // 3. Distal Epiphysis (Medial & Lateral Femoral Condyles) Spongy Bone + Red Marrow + Distal Articular Cartilage!
  const distSpongy = new THREE.Mesh(new THREE.SphereGeometry(0.185, 22, 16), spongyMat);
  distSpongy.scale.set(1.26, 0.88, 0.34);
  distSpongy.position.set(-0.02, -1.04, 0.005);
  distSpongy.userData.anatomyLabel = 'Distal Femoral Condyles — Spongy (Trabecular) Bone';

  const distEpiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -0.88, 0.028),
    new THREE.Vector3(-0.02, -0.92, 0.032),
    new THREE.Vector3(0.15, -0.87, 0.028),
  ]);
  const distEpiLine = new THREE.Mesh(new THREE.TubeGeometry(distEpiCurve, 18, 0.011, 8, false), cartMat);
  distEpiLine.userData.anatomyLabel = 'Distal Epiphyseal Line (Knee Growth Plate Scar)';

  const distCart = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 22, 14, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.42),
    cartMat
  );
  distCart.scale.set(1.28, 0.72, 0.75);
  distCart.position.set(-0.02, -1.08, -0.01);
  distCart.userData.anatomyLabel = 'Distal Articular Cartilage (Femoral Condyles — Knee Joint)';

  // 4. Peeled-Back Fibrous Periosteum Flap + White Sharpey's Perforating Fibers + Nutrient Artery & Vein!
  const perioCurvePts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    perioCurvePts.push(new THREE.Vector3(0.11 + t * 0.16, -0.34 + Math.sin(t * Math.PI) * 0.04, 0.04 + Math.pow(t, 1.4) * 0.15));
  }
  const perioFlap = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.38, 8, 4), periosteumMat);
  perioFlap.position.set(0.18, -0.32, 0.11);
  perioFlap.rotation.y = 0.65;
  perioFlap.rotation.z = -0.18;
  perioFlap.userData.anatomyLabel = 'Periosteum (Peeled Outer Fibrous & Osteogenic Membrane)';

  // Fine white Sharpey's collagen fibers anchoring Periosteum to Compact Bone
  const sharpeyMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let s = 0; s < 5; s++) {
    const sf = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), sharpeyMat);
    sf.rotation.z = Math.PI / 2 - 0.15;
    sf.position.set(0.13, -0.44 + s * 0.06, 0.06);
    longBoneInterior.add(sf);
  }

  // Bifurcating Nutrient Artery & Nutrient Vein entering Diaphysis Nutrient Foramen -> Medullary Canal!
  const nutArtMain = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, -0.56, 0.16),
    new THREE.Vector3(0.15, -0.34, 0.12),
    new THREE.Vector3(0.04, -0.16, 0.04),
    new THREE.Vector3(0.03, 0.36, 0.03),
  ]);
  const nutArtDown = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, -0.16, 0.04),
    new THREE.Vector3(0.01, -0.48, 0.03),
    new THREE.Vector3(-0.01, -0.82, 0.03),
  ]);
  const nutVeinMain = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.27, -0.58, 0.15),
    new THREE.Vector3(0.17, -0.36, 0.11),
    new THREE.Vector3(0.06, -0.18, 0.035),
    new THREE.Vector3(0.05, 0.32, 0.025),
  ]);
  const nutrientArt = new THREE.Mesh(new THREE.TubeGeometry(nutArtMain, 26, 0.014, 8, false), artMat);
  nutrientArt.userData.anatomyLabel = 'Nutrient Artery (Medullary & Endosteal Blood Supply)';
  const nutrientArtBr = new THREE.Mesh(new THREE.TubeGeometry(nutArtDown, 18, 0.012, 8, false), artMat);
  const nutrientVein = new THREE.Mesh(new THREE.TubeGeometry(nutVeinMain, 26, 0.013, 8, false), veinMat);
  nutrientVein.userData.anatomyLabel = 'Nutrient Vein';

  longBoneInterior.add(
    proxSpongyHead, proxSpongyNeck, proxTrochSpongy, proxCart, epiphysealLine,
    endosteumCanal, distSpongy, distEpiLine, distCart, perioFlap,
    nutrientArt, nutrientArtBr, nutrientVein
  );

  addPin(longBoneGroup, 'Articular Cartilage (Femoral Head)', [-0.46, 1.22, 0.08], '#0284c7', 'Smooth friction-free hyaline cartilage capping the hip joint surface; wears down in Osteoarthritis!');
  addPin(longBoneGroup, 'Spongy Bone & Red Bone Marrow', [0.32, 1.02, 0.12], '#dc2626', 'Porous trabecular bone network inside proximal Femur housing Red Bone Marrow — active hematopoiesis (RBC, WBC & platelet factory!).');
  addPin(longBoneGroup, 'Epiphyseal Line (Growth Plate)', [-0.44, 0.88, 0.10], '#0ea5e9', 'Cartilaginous epiphyseal plate drives lengthwise bone growth in childhood & fuses into the bony epiphyseal line in adulthood (Salter-Harris fracture site!).');
  addPin(longBoneGroup, 'Compact Bone & Endosteum', [-0.28, 0.24, 0.12], '#b45309', 'Dense outer cortical bone shaft (Diaphysis) resisting bending/weight; Endosteum lines the inner canal for bone remodeling.');
  addPin(longBoneGroup, 'Medullary Cavity & Yellow Marrow', [-0.30, -0.22, 0.12], '#eab308', 'Hollow central shaft filled with adipose Yellow Bone Marrow (energy reserve; can reconvert to red marrow in severe anemia!).');
  addPin(longBoneGroup, 'Periosteum, Sharpey\'s Fibers & Nutrient Artery', [0.40, -0.36, 0.18], '#e11d48', 'Tough pain-sensitive outer fibrous membrane anchored by Sharpey\'s fibers, supplying osteogenic cells & blood via the Nutrient Artery for fracture healing!');
  addPin(longBoneGroup, 'Distal Epiphysis (Femoral Condyles)', [0.34, -1.10, 0.12], '#0284c7', 'Flared distal femoral condyles coated in hyaline articular cartilage forming the upper knee joint.');

  // =========================================================================
  // SUB-MODE 8: PUBLICATION-GRADE MICROSCOPIC COMPACT & SPONGY BONE (OSTEON / HAVERSIAN!)
  // Curved cortical pie-sector wedge with alternating helical Collagen Lamellae,
  // Telescoping Hero Osteon, Stellate Osteocytes + Canaliculi, Haversian & Volkmann Canals,
  // Peeled Periosteum with Sharpey's Fibers, and 3D Trabecular Spongy Bone Lattice!
  // =========================================================================
  const osteonGroup = new THREE.Group();
  osteonGroup.visible = false;
  root.add(osteonGroup);

  // 1. Curved Radial Pie-Sector Wedge of Cortical Compact Bone (Outer -> Inner Circumferential Lamellae!)
  const wedgeShape = new THREE.Shape();
  const rInner = 0.44, rOuter = 1.06;
  const angStart = -0.35, angEnd = Math.PI * 0.62;
  wedgeShape.absarc(0, 0, rOuter, angStart, angEnd, false);
  wedgeShape.absarc(0, 0, rInner, angEnd, angStart, true);
  wedgeShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(wedgeShape, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 32,
  });
  wedgeGeo.rotateX(Math.PI / 2); // vertical along Y: top face at y = +0.54, bottom at y = -0.64!
  const corticalWedge = new THREE.Mesh(wedgeGeo, lamellaMatA);
  corticalWedge.position.set(0, 0.54, 0);
  corticalWedge.userData.anatomyLabel = 'Compact (Cortical) Bone — Interstitial & Circumferential Lamellae';
  osteonGroup.add(corticalWedge);

  // Outer & Inner Circumferential Lamellae Rim Arcs on Top Cross-Section
  [1.03, 0.99, 0.48, 0.45].forEach((rr) => {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(rr - 0.008, rr + 0.008, 36, 1, -angEnd, angEnd - angStart),
      darkBoneMat
    );
    arc.rotation.x = -Math.PI / 2;
    arc.position.y = 0.558;
    osteonGroup.add(arc);
  });

  // 2. 3D Spongy (Trabecular) Bone Honeycomb Lattice lining the Inner Medullary Cavity!
  const spongyInnerCore = new THREE.Mesh(
    new THREE.CylinderGeometry(rInner + 0.01, rInner - 0.01, 1.16, 24, 1, false, Math.PI * 0.5 - angEnd, angEnd - angStart),
    spongyMat
  );
  spongyInnerCore.position.set(0, -0.05, 0);
  spongyInnerCore.userData.anatomyLabel = 'Spongy (Trabecular) Bone & Red Marrow Sinusoids';
  osteonGroup.add(spongyInnerCore);

  // Sculpted Curved 3D Trabecular Bone Arches & Endosteal Struts projecting into the medullary space!
  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const a = angStart + 0.08 + ((i * 0.618033) % 1) * (angEnd - angStart - 0.16);
    const y = -0.56 + t * 1.04;
    const r0 = 0.16 + (i % 3) * 0.085;
    const strutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * r0, y, -Math.sin(a) * r0),
      new THREE.Vector3(Math.cos(a + 0.18) * (r0 + 0.12), y + 0.06, -Math.sin(a + 0.18) * (r0 + 0.12)),
      new THREE.Vector3(Math.cos(a + 0.08) * (rInner - 0.01), y - 0.04, -Math.sin(a + 0.08) * (rInner - 0.01)),
    ]);
    const strut = new THREE.Mesh(new THREE.TubeGeometry(strutCurve, 10, 0.022, 6, false), boneMat);
    strut.userData.anatomyLabel = 'Trabeculae (Spongy Bone Stress Struts)';
    osteonGroup.add(strut);
  }

  // 3. Packed Cross-Sectional Osteons on the Top Cortical Surface (Concentric Lamellae + Central Vessels!)
  const osteonSpots = [
    [0.74, 0.02], [0.84, 0.34], [0.62, 0.32], [0.86, 0.68],
    [0.64, 0.68], [0.82, 1.02], [0.60, 1.04], [0.76, 1.38], [0.60, 1.56], [0.88, 1.66],
  ];
  osteonSpots.forEach(([rad, ang]) => {
    const ox = Math.cos(ang) * rad;
    const oz = -Math.sin(ang) * rad;
    [0.115, 0.082, 0.052].forEach((r, idx) => {
      const lam = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 6, 22), idx % 2 === 0 ? darkBoneMat : boneMat);
      lam.rotation.x = Math.PI / 2;
      lam.position.set(ox, 0.558, oz);
      osteonGroup.add(lam);
    });
    const hHole = new THREE.Mesh(new THREE.CircleGeometry(0.024, 12), new THREE.MeshBasicMaterial({ color: 0x3b1820 }));
    hHole.rotation.x = -Math.PI / 2;
    hHole.position.set(ox, 0.560, oz);
    const hArtDot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), artMat);
    hArtDot.position.set(ox - 0.007, 0.564, oz);
    const hVeinDot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), veinMat);
    hVeinDot.position.set(ox + 0.008, 0.564, oz);
    osteonGroup.add(hHole, hArtDot, hVeinDot);
  });

  // 4. Telescoping 4-Tier HERO OSTEON (Alternating Helical Collagen Lamellae + Stellate Osteocytes & Canaliculi!)
  const heroOsteon = new THREE.Group();
  heroOsteon.position.set(0.36, 0.56, -0.68);

  const tierSpecs = [
    { r: 0.205, h: 0.52, y: 0.18, mat: lamellaMatA, lbl: 'Outer Concentric Lamella (Helical Collagen +32°)' },
    { r: 0.155, h: 0.66, y: 0.28, mat: lamellaMatB, lbl: 'Middle Concentric Lamella (Helical Collagen -32°)' },
    { r: 0.108, h: 0.80, y: 0.37, mat: lamellaMatA, lbl: 'Inner Concentric Lamella (Alternating Fibers Resist Torsion!)' },
    { r: 0.068, h: 0.92, y: 0.44, mat: lamellaMatB, lbl: 'Innermost Haversian Lamella' },
  ];
  tierSpecs.forEach((t) => {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(t.r, t.r, t.h, 28), t.mat);
    cyl.position.y = t.y;
    cyl.userData.anatomyLabel = t.lbl;
    heroOsteon.add(cyl);
  });

  // Central Haversian Neurovascular Triad (Arteriole + Venule + Unmyelinated Nerve!)
  const havArt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.12, 10), artMat);
  havArt.position.set(-0.019, 0.50, 0.006);
  havArt.userData.anatomyLabel = 'Haversian Arteriole (Central Canal)';
  const havVein = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.12, 10), veinMat);
  havVein.position.set(0.019, 0.50, -0.006);
  havVein.userData.anatomyLabel = 'Haversian Venule (Central Canal)';
  const havNerve = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 1.10, 8), nerveMat);
  havNerve.position.set(0.0, 0.49, 0.022);
  havNerve.userData.anatomyLabel = 'Haversian Nerve Fiber';

  // Stellate Osteocytes inside Lacunae with delicate radiating Canaliculi channels!
  const osteocyteMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.35 });
  const canaliculiMat = new THREE.MeshBasicMaterial({ color: 0x7c3aed });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tierR = i % 2 === 0 ? 0.178 : 0.130;
    const tierY = i % 2 === 0 ? 0.445 : 0.615;
    const ox = Math.cos(a) * tierR;
    const oz = Math.sin(a) * tierR;
    const oc = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), osteocyteMat);
    oc.scale.set(1.4, 0.65, 0.9);
    oc.position.set(ox, tierY, oz);
    oc.rotation.y = -a;
    oc.userData.anatomyLabel = 'Osteocyte inside Lacuna (Connected via Canaliculi)';
    heroOsteon.add(oc);
    // Radial canaliculi micro-ray linking to adjacent lamella
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.052, 5), canaliculiMat);
    ray.rotation.z = Math.PI / 2;
    ray.rotation.y = -a;
    ray.position.set(Math.cos(a) * (tierR - 0.018), tierY, Math.sin(a) * (tierR - 0.018));
    heroOsteon.add(ray);
  }
  heroOsteon.add(havArt, havVein, havNerve);
  osteonGroup.add(heroOsteon);

  // 5. Cut-Face Longitudinal Haversian Canals + Horizontal Volkmann's Perforating Canals!
  const volkCutGroup = new THREE.Group();
  const makeVesselTube = (pts, r, mat, lbl) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 20, r, 8, false), mat);
    m.userData.anatomyLabel = lbl;
    return m;
  };
  // Cut face along angStart (-0.35 rad -> front-right face!)
  const cosS = Math.cos(angStart), sinS = -Math.sin(angStart);
  const fPt = (r, y, off = 0.018) => [cosS * r - sinS * off, y, sinS * r + cosS * off];

  volkCutGroup.add(
    makeVesselTube([fPt(0.62, -0.58), fPt(0.62, 0.56)], 0.015, artMat, 'Haversian Canal Arteriole'),
    makeVesselTube([fPt(0.65, -0.58), fPt(0.65, 0.56)], 0.014, veinMat, 'Haversian Canal Venule'),
    makeVesselTube([fPt(0.88, -0.58), fPt(0.88, 0.56)], 0.015, artMat, 'Haversian Canal Arteriole'),
    makeVesselTube([fPt(0.91, -0.58), fPt(0.91, 0.56)], 0.014, veinMat, 'Haversian Canal Venule'),
    // Horizontal Volkmann's Perforating Canals linking Periosteum -> Outer Osteon -> Inner Osteon -> Marrow!
    makeVesselTube([fPt(1.16, -0.18, 0.06), fPt(0.88, -0.14), fPt(0.62, -0.12), fPt(0.42, -0.10)], 0.015, artMat, 'Volkmann\'s (Perforating) Canal — Artery'),
    makeVesselTube([fPt(1.16, -0.22, 0.06), fPt(0.91, -0.18), fPt(0.65, -0.16), fPt(0.42, -0.14)], 0.013, veinMat, 'Volkmann\'s (Perforating) Canal — Vein'),
    makeVesselTube([fPt(0.88, 0.22), fPt(0.62, 0.20)], 0.013, artMat, 'Volkmann\'s Anastomosing Canal')
  );
  osteonGroup.add(volkCutGroup);

  // 6. Peeled-Back Vascular Periosteum + White Sharpey's Perforating Fibers!
  const periFlapShape = new THREE.PlaneGeometry(0.56, 0.88, 12, 4);
  const posAttr = periFlapShape.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const t = (px + 0.28) / 0.56;
    posAttr.setZ(i, t * t * 0.08);
  }
  periFlapShape.computeVertexNormals();
  const smoothPerioMat = new THREE.MeshStandardMaterial({
    color: 0xe6d3b8,
    emissive: 0x3b2e1e,
    emissiveIntensity: 0.16,
    map: textures.bone,
    roughness: 0.58,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const periostOuter = new THREE.Mesh(periFlapShape, smoothPerioMat);
  periostOuter.position.set(1.20, -0.10, 0.34);
  periostOuter.rotation.y = Math.PI * 0.30;
  periostOuter.userData.anatomyLabel = 'Periosteum (Outer Fibrous & Cellular Membrane)';

  // Sharpey's Collagen Fibers bridging the peeled Periosteum into the Outer Circumferential Lamellae!
  for (let i = 0; i < 7; i++) {
    const sfCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.98, -0.45 + i * 0.14, 0.34),
      new THREE.Vector3(1.14, -0.44 + i * 0.14, 0.36 + (i % 2) * 0.02),
    ]);
    const sf = new THREE.Mesh(new THREE.TubeGeometry(sfCurve, 8, 0.005, 6, false), sharpeyMat);
    sf.userData.anatomyLabel = 'Sharpey\'s Perforating Collagen Fibers (Periosteal Anchor)';
    osteonGroup.add(sf);
  }

  const periArt = makeVesselTube(
    [[1.12, -0.58, 0.30], [1.14, -0.22, 0.36], [1.18, 0.18, 0.42]],
    0.018,
    artMat,
    'Periosteal Artery (Feeds Volkmann\'s Canals)'
  );
  const periVein = makeVesselTube(
    [[1.14, -0.58, 0.26], [1.16, -0.22, 0.32], [1.20, 0.18, 0.38]],
    0.016,
    veinMat,
    'Periosteal Vein'
  );
  osteonGroup.add(periostOuter, periArt, periVein);

  addPin(osteonGroup, 'Osteon (Haversian System — Telescoping)', [0.36, 1.48, -0.68], '#d97706', 'Basic structural cylinder of compact bone: alternating helical collagen Lamellae resist both bending and twisting forces!');
  addPin(osteonGroup, 'Lamellae, Osteocytes & Canaliculi', [0.06, 1.06, -0.84], '#7c3aed', 'Stellate Osteocytes live inside lacunae between concentric Lamellae and exchange nutrients via microscopic Canaliculi!');
  addPin(osteonGroup, 'Haversian (Central) Canal Triad', [0.64, 1.32, -0.62], '#dc2626', 'Vertical central tunnel inside every Osteon housing an arteriole, venule & nerve fiber.');
  addPin(osteonGroup, 'Spongy (Trabecular) Bone & Endosteum', [0.08, 0.42, -0.14], '#e11d48', 'Lightweight 3D honeycombed trabecular arches aligned along mechanical load lines (Wolff\'s Law) enclosing Red Marrow.');
  addPin(osteonGroup, 'Volkmann\'s (Perforating) Canals', [0.84, -0.18, 0.34], '#dc2626', 'Horizontal cross-tunnels connecting neighboring Haversian Canals to the outer Periosteum blood supply.');
  addPin(osteonGroup, 'Periosteum & Sharpey\'s Fibers', [1.28, -0.16, 0.44], '#b45309', 'Fibrous vascular outer covering anchored by Sharpey\'s collagen fibers, supplying osteoblasts for fracture healing.');

  const getCameraForSubMode = (sub, view = 'anterior') => {
    if (sub === 'full_skeleton') {
      if (view === 'posterior') return { pos: [-0.18, 0.08, -5.25], target: [-0.05, 0.0, 0] };
      if (view === 'lateral') return { pos: [5.15, 0.08, 0.35], target: [0.0, 0.0, 0.15] };
      return { pos: [0.18, 0.08, 5.25], target: [0.06, 0.0, 0] };
    }
    if (sub === 'skull_bones') {
      return { pos: [0.35, 0.12, 3.65], target: [0.10, 0.02, 0] };
    }
    if (sub === 'spine_pelvis') {
      return { pos: [0.32, 0.10, 4.95], target: [0.10, 0.04, 0] };
    }
    if (sub === 'ribcage_shoulder') {
      return { pos: [0.38, 0.16, 4.25], target: [0.12, 0.06, 0] };
    }
    if (sub === 'hand_bones') {
      return { pos: [0.25, 0.06, 4.55], target: [0.08, 0.02, 0] };
    }
    if (sub === 'foot_bones') {
      return { pos: [0.32, 0.22, 4.45], target: [0.08, -0.06, 0] };
    }
    if (sub === 'long_bone') {
      return { pos: [0.22, 0.04, 4.95], target: [0.02, 0.0, 0] };
    }
    return { pos: [3.15, 2.25, 4.05], target: [0.35, 0.34, -0.15] };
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
    if (typeof params.cutaway === 'boolean') {
      state.cutaway = params.cutaway;
      femurRealMats.forEach((m) => {
        m.clippingPlanes = state.cutaway ? [femurClipPlane] : [];
        m.needsUpdate = true;
      });
      longBoneInterior.visible = state.cutaway;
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
      heroOsteon.position.y = 0.56 + Math.sin(time * 1.4) * 0.045;
    }
  };

  const getTelemetry = () => ({ subMode: state.subMode, showOutline: state.showOutline, cutaway: state.cutaway, loaded: state.loaded });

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
