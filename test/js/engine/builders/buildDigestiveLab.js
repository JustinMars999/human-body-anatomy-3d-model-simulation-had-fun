import * as THREE from 'three';
import { getMedicalTextures } from '../textures.js';
import { makePinLabel } from '../labels.js';
import { loadNihAlignedOrgan } from '../zAnatomyLoader.js';
import { NIH_ORGANS } from '../../data/nihCatalog.js';

export const GI_STAGES = [
  {
    id: 0,
    tStart: 0.0,
    tEnd: 0.16,
    organ: '1. Mouth & Esophagus',
    ph: 'pH 6.8 (Neutral)',
    enzymes: 'Salivary α-Amylase (starch → maltose) · Lingual Lipase',
    action: 'Peristalsis propels chewed food bolus past Lower Esophageal Sphincter (LES)',
    color: 0xf59e0b,
  },
  {
    id: 1,
    tStart: 0.16,
    tEnd: 0.34,
    organ: '2. Stomach (Gastric Churning)',
    ph: 'pH 1.5 – 2.0 (Strong HCl)',
    enzymes: 'Pepsin (protein → peptides) · HCl & Intrinsic Factor (Vit B12)',
    action: 'Rugae churn bolus into acidic Chyme; Pyloric Sphincter meters release',
    color: 0xea580c,
  },
  {
    id: 2,
    tStart: 0.34,
    tEnd: 0.50,
    organ: '3. Duodenum + Bile & Pancreas',
    ph: 'pH 7.5 – 8.0 (HCO₃⁻ Neutralized)',
    enzymes: 'Bile Salts (emulsify fat) · Pancreatic Lipase, Amylase & Trypsin',
    action: 'CCK triggers green Bile squirt + Secretin releases alkaline Pancreatic juice!',
    color: 0x84cc16,
  },
  {
    id: 3,
    tStart: 0.50,
    tEnd: 0.76,
    organ: '4. Jejunum & Ileum (Absorption)',
    ph: 'pH 7.0 – 7.5',
    enzymes: 'Brush-border Lactase, Maltase, Sucrase & Enterokinase',
    action: '>90% nutrients absorbed (Fe²⁺ Duod · Folate Jej · B12 Ileum) → Hepatic Portal Vein!',
    color: 0xd97706,
  },
  {
    id: 4,
    tStart: 0.76,
    tEnd: 1.0,
    organ: '5. Large Intestine (Colon → Rectum)',
    ph: 'pH 5.5 – 7.0',
    enzymes: 'Gut Microbiome Fermentation → Vitamin K & Short-Chain Fatty Acids',
    action: 'Reabsorbs ~1.5 L water & electrolytes; condenses waste into stool',
    color: 0x78350f,
  },
];

/**
 * REAL NIH CT Digestive Process & Microscopic Intestinal Villus Lab (2 Interactive Modules!):
 *  1) 'gi_tract'     — Real NIH Visible Human CT Liver, Pancreas, Small Intestine & Colon +
 *                      Anatomical Esophagus, J-Shaped Stomach, Gallbladder & Duodenal C-Loop +
 *                      Live 5-Stage Bolus→Chyme→Stool Journey, Green Bile & Cyan Pancreatic Secretion,
 *                      and Golden Portal Vein Nutrient Delivery to the Liver!
 *  2) 'villus_micro' — Magnified 3D Small Intestinal Villus Cutaway (Enterocytes, Brush-Border Microvilli,
 *                      Goblet Cells, Blood Capillary Network absorbing Glucose/Amino Acids, Central Green
 *                      Lacteal absorbing Fat Chylomicrons) + "Celiac Villous Atrophy" Clinical Toggle!
 */
export function buildDigestiveLab(onLabelSelect = null) {
  const textures = getMedicalTextures();
  const root = new THREE.Group();
  root.name = 'DigestiveLabRoot';

  const state = {
    subMode: 'gi_tract', // 'gi_tract' | 'villus_micro' | 'liver_bile' | 'renal_urinary'
    playing: true,
    progress: 0.0, // 0..1 continuous digestion journey
    speed: 1.0,
    celiacAtrophy: false,
    cckMeal: false, // Liver & Gallbladder fatty-meal CCK bile surge!
    renalMode: 'normal', // 'normal' | 'adh_dehydrated' | 'voiding'
    bladderFill: 0.55,
    loadedGi: false,
    loadedLiver: false,
    loadedRenal: false,
  };

  const addPin = (parent, text, pos, color, fn) => {
    const p = makePinLabel(text, { color, fn, onClick: () => onLabelSelect && onLabelSelect(text, fn) });
    p.position.set(...pos);
    parent.add(p);
    return p;
  };

  // =========================================================================
  // SUB-MODE 1: REAL NIH CT FULL DIGESTIVE TRACT & LIVE 5-STAGE BOLUS JOURNEY
  // =========================================================================
  const giGroup = new THREE.Group();
  root.add(giGroup);

  // Master NIH CCF millimeter container scaled 3.1× centered on upper abdomen/GI tract!
  const GI_SCALE = 3.1;
  const GI_ORIGIN = new THREE.Vector3(0.01, 0.27, 0.01);
  const giCcf = new THREE.Group();
  giCcf.scale.setScalar(GI_SCALE);
  giCcf.position.set(0.0, -0.02, 0.0);
  giGroup.add(giCcf);

  const giLoadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.014, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.78 })
  );
  giGroup.add(giLoadRing);

  let giStreamStarted = false;
  const ensureGiLoaded = () => {
    if (giStreamStarted) return;
    giStreamStarted = true;

    const addNihOrgan = (meta, label, matCfg) => {
      loadNihAlignedOrgan({
        url: meta.url,
        tr: meta.tr,
        dim: meta.dim,
        name: label,
        materialFn: (_n, origMat) => {
          const cloneOne = (m) => {
            const cm = m.clone();
            if (matCfg.color !== undefined) cm.color = new THREE.Color(matCfg.color);
            cm.roughness = matCfg.roughness ?? 0.42;
            cm.metalness = 0.04;
            if (matCfg.opacity !== undefined && matCfg.opacity < 1) {
              cm.transparent = true;
              cm.opacity = matCfg.opacity;
              cm.depthWrite = false;
            }
            return cm;
          };
          return Array.isArray(origMat) ? origMat.map(cloneOne) : cloneOne(origMat);
        },
      })
        .then((model) => {
          model.position.sub(GI_ORIGIN);
          giCcf.add(model);
          giLoadRing.visible = false;
          state.loadedGi = true;
        })
        .catch(() => {
          giLoadRing.visible = false;
        });
    };

    // 1. REAL NIH CT Liver (translucent so Gallbladder, Bile Duct & Portal Vein show cleanly!)
    addNihOrgan(NIH_ORGANS.liver, 'Liver — Bile Synthesis & Portal Detox (NIH CT)', {
      color: 0x99332b,
      roughness: 0.36,
      opacity: 0.56,
    });
    // 2. REAL NIH CT Pancreas (warm golden-amber exocrine/endocrine gland)
    addNihOrgan(NIH_ORGANS.pancreas, 'Pancreas — Lipase, Amylase, Trypsin & HCO₃⁻ (NIH CT)', {
      color: 0xf59e0b,
      roughness: 0.44,
      opacity: 0.94,
    });
    // 3. REAL NIH CT Small Intestine (translucent rose-peach so live chyme & absorption glow inside!)
    addNihOrgan(NIH_ORGANS.small_intestine, 'Small Intestine — Jejunum & Ileum Absorption (NIH CT)', {
      color: 0xe69590,
      roughness: 0.46,
      opacity: 0.38,
    });
    // 4. REAL NIH CT Large Intestine / Colon & Rectum (translucent so stool transit shines cleanly!)
    addNihOrgan(NIH_ORGANS.large_intestine, 'Large Intestine — Colon Water & Vit K Absorption (NIH CT)', {
      color: 0xc97b74,
      roughness: 0.48,
      opacity: 0.44,
    });
  };

  // --- ANATOMICAL ESOPHAGUS, J-SHAPED STOMACH, GALLBLADDER, DUODENUM & HEPATIC PORTAL VEIN (in CCF meters!) ---
  const mucosaGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe27a7e,
    roughness: 0.34,
    clearcoat: 0.18,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bileMat = new THREE.MeshPhysicalMaterial({
    color: 0x16a34a,
    emissive: 0x14532d,
    emissiveIntensity: 0.35,
    roughness: 0.26,
    clearcoat: 0.25,
  });
  const pancDuctMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0e7490, emissiveIntensity: 0.3, roughness: 0.3 });
  const portalMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c3aed,
    roughness: 0.32,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  // Helper to convert CCF meter coords -> giCcf local coords (shifted by -GI_ORIGIN)
  const ccfPt = (x, y, z) => new THREE.Vector3(x - GI_ORIGIN.x, y - GI_ORIGIN.y, z - GI_ORIGIN.z);

  // 1. Esophagus (Pharynx -> Lower Esophageal Sphincter at Gastric Cardia)
  const esophCurve = new THREE.CatmullRomCurve3([
    ccfPt(0.005, 0.67, 0.00),
    ccfPt(0.008, 0.56, -0.015),
    ccfPt(0.012, 0.47, -0.005),
    ccfPt(0.022, 0.415, 0.022),
  ]);
  const esophMesh = new THREE.Mesh(new THREE.TubeGeometry(esophCurve, 26, 0.014, 14, false), mucosaGlassMat);
  esophMesh.userData.anatomyLabel = 'Esophagus (Peristalsis & Lower Esophageal Sphincter)';
  giCcf.add(esophMesh);

  // 2. Sculpted Translucent J-Shaped Stomach (Fundus, Body, Antrum & Pyloric Sphincter tucked under NIH Liver!)
  const stomachPoints = [
    [0.022, 0.415, 0.022, 0.016], // Cardia
    [0.072, 0.422, 0.015, 0.044], // Fundus dome
    [0.088, 0.372, 0.036, 0.048], // Body (Greater Curvature)
    [0.055, 0.325, 0.048, 0.038], // Gastric Antrum
    [0.004, 0.328, 0.034, 0.019], // Pyloric Sphincter
  ];
  const stomachGroup = new THREE.Group();
  stomachPoints.forEach(([x, y, z, r], idx) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), mucosaGlassMat);
    s.position.copy(ccfPt(x, y, z));
    if (idx === 1 || idx === 2) s.scale.set(1.15, 1.05, 0.85);
    s.userData.anatomyLabel = 'Stomach (Fundus, Body, Antrum — HCl pH 1.5 & Pepsin!)';
    stomachGroup.add(s);
  });
  // Glowing golden-amber Gastric Acid pool inside lower stomach body!
  const acidPool = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 18, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.62 })
  );
  acidPool.position.copy(ccfPt(0.068, 0.352, 0.042));
  acidPool.scale.set(1.25, 0.9, 0.78);
  acidPool.userData.anatomyLabel = 'Gastric Acid Pool (HCl + Pepsin + Intrinsic Factor)';
  giCcf.add(stomachGroup, acidPool);

  // 3. Duodenal C-Loop wrapping around Head of real NIH Pancreas
  const duodCurve = new THREE.CatmullRomCurve3([
    ccfPt(0.004, 0.328, 0.034),
    ccfPt(-0.034, 0.322, 0.022),
    ccfPt(-0.042, 0.285, 0.014),
    ccfPt(-0.016, 0.258, 0.018),
    ccfPt(0.025, 0.268, 0.028),
  ]);
  const duodMesh = new THREE.Mesh(new THREE.TubeGeometry(duodCurve, 26, 0.016, 12, false), mucosaGlassMat);
  duodMesh.userData.anatomyLabel = 'Duodenum C-Loop (Major Duodenal Papilla — Ampulla of Vater)';
  giCcf.add(duodMesh);

  // 4. Emerald-Green Pear-Shaped Gallbladder + Common Bile Duct + Main Pancreatic Duct -> Duodenum!
  const gallbladder = new THREE.Mesh(new THREE.SphereGeometry(0.022, 18, 14), bileMat);
  gallbladder.scale.set(0.85, 1.45, 0.85);
  gallbladder.rotation.z = 0.42;
  gallbladder.position.copy(ccfPt(-0.068, 0.332, 0.056));
  gallbladder.userData.anatomyLabel = 'Gallbladder (Concentrates Bile — Contracts via CCK!)';

  const bileDuctCurve = new THREE.CatmullRomCurve3([
    ccfPt(-0.064, 0.342, 0.052),
    ccfPt(-0.044, 0.345, 0.032),
    ccfPt(-0.038, 0.312, 0.020),
    ccfPt(-0.041, 0.288, 0.015), // Ampulla of Vater!
  ]);
  const bileDuctMesh = new THREE.Mesh(new THREE.TubeGeometry(bileDuctCurve, 20, 0.0055, 8, false), bileMat);
  bileDuctMesh.userData.anatomyLabel = 'Common Bile Duct (Carries Bile Salts to Duodenum)';

  const pancDuctCurve = new THREE.CatmullRomCurve3([
    ccfPt(0.062, 0.342, 0.014),
    ccfPt(0.016, 0.325, 0.014),
    ccfPt(-0.018, 0.304, 0.015),
    ccfPt(-0.041, 0.288, 0.015), // Joins CBD at Ampulla of Vater!
  ]);
  const pancDuctMesh = new THREE.Mesh(new THREE.TubeGeometry(pancDuctCurve, 20, 0.005, 8, false), pancDuctMat);
  pancDuctMesh.userData.anatomyLabel = 'Main Pancreatic Duct (Wirsung — HCO₃⁻, Lipase, Amylase, Trypsin)';
  giCcf.add(gallbladder, bileDuctMesh, pancDuctMesh);

  // 5. Hepatic Portal Vein (Violet vessel carrying absorbed glucose & amino acids from Gut -> Liver!)
  const portalCurve = new THREE.CatmullRomCurve3([
    ccfPt(0.025, 0.195, 0.055),
    ccfPt(-0.010, 0.265, 0.035),
    ccfPt(-0.035, 0.345, 0.025),
    ccfPt(-0.065, 0.388, 0.018), // enters Liver Porta Hepatis!
  ]);
  const portalMesh = new THREE.Mesh(new THREE.TubeGeometry(portalCurve, 22, 0.009, 10, false), portalMat);
  portalMesh.userData.anatomyLabel = 'Hepatic Portal Vein (Carries 75% Liver Blood + Absorbed Nutrients!)';
  giCcf.add(portalMesh);

  // --- MASTER 5-STAGE CONTINUOUS DIGESTIVE PATHWAY (Mouth -> Esophagus -> Stomach -> Duodenum -> Jejunum/Ileum -> Colon -> Rectum!) ---
  const giFullCurve = new THREE.CatmullRomCurve3([
    // Stage 1: Mouth & Esophagus (t: 0.00 - 0.16)
    ccfPt(0.005, 0.67, 0.01),
    ccfPt(0.008, 0.56, -0.01),
    ccfPt(0.015, 0.46, 0.005),
    ccfPt(0.024, 0.415, 0.024),
    // Stage 2: Stomach Churning (t: 0.16 - 0.34)
    ccfPt(0.072, 0.415, 0.022),
    ccfPt(0.088, 0.365, 0.042),
    ccfPt(0.052, 0.326, 0.052),
    ccfPt(0.004, 0.328, 0.036),
    // Stage 3: Duodenum C-Loop (t: 0.34 - 0.50)
    ccfPt(-0.034, 0.322, 0.022),
    ccfPt(-0.042, 0.285, 0.016),
    ccfPt(-0.016, 0.258, 0.022),
    ccfPt(0.028, 0.265, 0.036),
    // Stage 4: Coiled Small Intestine — Jejunum -> Ileum (t: 0.50 - 0.74)
    ccfPt(0.048, 0.242, 0.052),
    ccfPt(-0.018, 0.215, 0.062),
    ccfPt(0.058, 0.186, 0.062),
    ccfPt(-0.012, 0.158, 0.058),
    ccfPt(0.042, 0.128, 0.048),
    ccfPt(-0.056, 0.105, 0.032), // Ileocecal Valve (RLQ!)
    // Stage 5: Large Intestine — strictly INSIDE real NIH CT Colon lumen (Cecum -> Ascending -> Transverse -> Descending -> Sigmoid -> Rectum!)
    ccfPt(-0.092, 0.092, 0.026), // Cecum (RLQ)
    ccfPt(-0.096, 0.195, 0.016), // Ascending Colon
    ccfPt(-0.084, 0.292, 0.022), // Hepatic Flexure (under Liver)
    ccfPt(-0.010, 0.278, 0.078), // Transverse Colon (Mid-Anterior)
    ccfPt(0.068, 0.320, 0.042),  // Transverse Colon (Left)
    ccfPt(0.106, 0.352, 0.002),  // Splenic Flexure (LUQ)
    ccfPt(0.112, 0.222, -0.016), // Descending Colon (Upper)
    ccfPt(0.102, 0.118, -0.012), // Descending Colon (Lower)
    ccfPt(0.062, 0.068, -0.008), // Sigmoid Colon
    ccfPt(0.018, 0.052, -0.028), // Rectosigmoid Junction
    ccfPt(0.002, 0.008, -0.042), // Upper Rectum
    ccfPt(0.000, -0.022, -0.042), // Lower Rectum (smooth fade inside lumen — never drops out!)
  ]);

  // Glowing Animated Bolus -> Chyme -> Stool Cluster + Halo Ring (sized cleanly inside colon lumen!)
  const bolusGroup = new THREE.Group();
  bolusGroup.userData.anatomyLabel = 'Food Bolus / Chyme / Stool (Live GI Digestion Tracer)';
  const bolusMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.55, roughness: 0.3, transparent: true, opacity: 1.0 });
  const bolusCore = new THREE.Mesh(new THREE.SphereGeometry(0.013, 16, 12), bolusMat);
  const bolusHaloMat = new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const bolusHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.016, 0.021, 24),
    bolusHaloMat
  );
  bolusGroup.add(bolusCore, bolusHalo);
  giCcf.add(bolusGroup);

  // Peristaltic Contraction Ring traveling along the Esophagus during Stage 1!
  const periRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.019, 0.004, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
  );
  periRing.userData.anatomyLabel = 'Esophageal Peristalsis Wave (Smooth Muscle Contraction)';
  giCcf.add(periRing);

  // Animated Green Bile Droplets (Gallbladder -> Duodenum) & Cyan Pancreatic Enzyme Droplets (Pancreas -> Duodenum)!
  const bileDrops = [];
  const pancDrops = [];
  const bileDropMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const pancDropMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  for (let i = 0; i < 6; i++) {
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), bileDropMat);
    bd.userData.anatomyLabel = 'Bile Salts (Emulsifies Dietary Fats in Duodenum)';
    const pd = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), pancDropMat);
    pd.userData.anatomyLabel = 'Pancreatic Enzymes (HCO₃⁻, Lipase, Amylase, Trypsin)';
    giCcf.add(bd, pd);
    bileDrops.push({ mesh: bd, phase: i / 6 });
    pancDrops.push({ mesh: pd, phase: i / 6 });
  }

  // Animated Golden Absorbed Nutrient Particles streaming up the Hepatic Portal Vein -> Liver during Stage 4!
  const portalNutrients = [];
  const nutMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (let i = 0; i < 8; i++) {
    const nm = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 8), nutMat);
    nm.userData.anatomyLabel = 'Absorbed Glucose & Amino Acids (Entering Hepatic Portal Vein → Liver)';
    giCcf.add(nm);
    portalNutrients.push({ mesh: nm, phase: i / 8 });
  }

  // Clickable 3D Clinical Labels for GI Tract
  addPin(giGroup, '1. Mouth & Esophagus (Salivary Amylase)', [0.08, 1.12, 0.14], '#f59e0b', 'Chewing + Salivary α-Amylase begin starch digestion in the mouth; Esophageal peristalsis pushes the bolus down to the Stomach (pH 6.8).');
  addPin(giGroup, '2. Stomach (HCl pH 1.5 & Pepsin)', [0.56, 0.42, 0.24], '#ea580c', 'Parietal cells make HCl & Intrinsic Factor (essential for Vitamin B12!); Chief cells make Pepsinogen → Pepsin to digest protein.');
  addPin(giGroup, '3. Liver & Gallbladder (Green Bile)', [-0.58, 0.44, 0.24], '#16a34a', 'Real NIH CT Liver produces Bile; Gallbladder stores & squirts Bile via CCK into the Duodenum to emulsify dietary fats!');
  addPin(giGroup, '4. Pancreas & Duodenum (pH 8.0)', [-0.46, 0.06, 0.20], '#06b6d4', 'Real NIH CT Pancreas secretes HCO₃⁻ (neutralizes stomach acid!) + Lipase, Amylase & Trypsinogen into the Duodenal C-loop.');
  addPin(giGroup, '5. Small Intestine → Portal Vein', [0.54, -0.30, 0.26], '#7c3aed', 'Real NIH CT Jejunum & Ileum absorb >90% of nutrients (Iron Duod · Folate Jej · B12 Ileum) straight up the Hepatic Portal Vein to the Liver!');
  addPin(giGroup, '6. Large Intestine (Water & Vit K)', [-0.54, -0.68, 0.22], '#b45309', 'Real NIH CT Colon reabsorbs water/electrolytes & hosts beneficial bacteria producing Vitamin K and short-chain fatty acids.');

  // =========================================================================
  // SUB-MODE 2: MICROSCOPIC INTESTINAL VILLUS & BRUSH-BORDER ABSORPTION!
  // Includes "Simulate Celiac Villous Atrophy" toggle for medical students!
  // =========================================================================
  const villusGroup = new THREE.Group();
  villusGroup.visible = false;
  root.add(villusGroup);

  const mucosaBaseMat = new THREE.MeshStandardMaterial({ color: 0xe69590, roughness: 0.48 });
  const enterocyteMat = new THREE.MeshPhysicalMaterial({ color: 0xf4a9a8, roughness: 0.36, clearcoat: 0.12, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const gobletMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.22, clearcoat: 0.25 });
  const brushMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.42 });
  const artMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3 });
  const lactealMat = new THREE.MeshPhysicalMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.25, roughness: 0.28 });

  // Submucosa & Muscularis Mucosae Base Platform
  const submucosa = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.52, 0.38, 36), mucosaBaseMat);
  submucosa.position.set(0, -0.96, 0);
  submucosa.userData.anatomyLabel = 'Submucosa & Muscularis Mucosae (Vascular & Lymphatic Plexus)';
  villusGroup.add(submucosa);

  // Two Flanking Background Villi (Scale vertically during Celiac Villous Atrophy!)
  const villusMorphGroup = new THREE.Group();
  villusMorphGroup.position.set(0, -0.78, 0);
  villusGroup.add(villusMorphGroup);

  const makeOuterVillus = (xPos, zPos, scaleXZ = 0.78) => {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.CapsuleGeometry(0.32 * scaleXZ, 1.12, 12, 20), enterocyteMat);
    dome.position.set(xPos, 0.68, zPos);
    dome.userData.anatomyLabel = 'Adjacent Intestinal Villus (Increases Surface Area ~600×!)';
    g.add(dome);
    return g;
  };
  villusMorphGroup.add(makeOuterVillus(-0.92, -0.22, 0.82), makeOuterVillus(0.92, -0.22, 0.82));

  // HERO CENTRAL VILLUS CUTAWAY (Open anteriorly facing +Z so Capillary Network & Green Lacteal shine inside!)
  const heroBackShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.50, 1.32, 28, 1, false, Math.PI, Math.PI),
    enterocyteMat
  );
  heroBackShell.position.set(0, 0.68, 0);
  heroBackShell.userData.anatomyLabel = 'Columnar Enterocytes (Simple Columnar Epithelium)';

  const heroCapDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 26, 16, Math.PI, Math.PI, 0, Math.PI * 0.5),
    enterocyteMat
  );
  heroCapDome.position.set(0, 1.34, 0);
  villusMorphGroup.add(heroBackShell, heroCapDome);

  // Individual Columnar Enterocytes & Pale-Blue Mucus Goblet Cells lining the cutaway rim + Golden Microvilli Brush Border!
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const ang = t * Math.PI; // 0 (right) -> PI/2 (top) -> PI (left)
    const cx = Math.cos(ang) * 0.48;
    const cy = ang < 0.35 || ang > Math.PI - 0.35 ? 0.25 + (i % 5) * 0.22 : 1.34 + Math.sin(ang) * 0.46;
    // Arrange cleanly along left wall, arched top, and right wall!
    let px, py, rotZ;
    if (i < 5) {
      px = -0.46;
      py = 0.24 + i * 0.25;
      rotZ = Math.PI / 2;
    } else if (i < 10) {
      const a = Math.PI - ((i - 5) / 4) * Math.PI;
      px = Math.cos(a) * 0.45;
      py = 1.32 + Math.sin(a) * 0.44;
      rotZ = a - Math.PI / 2;
    } else {
      px = 0.46;
      py = 1.24 - (i - 10) * 0.25;
      rotZ = -Math.PI / 2;
    }
    const isGoblet = i === 2 || i === 7 || i === 12;
    const cell = new THREE.Mesh(
      new THREE.CapsuleGeometry(isGoblet ? 0.072 : 0.056, 0.14, 6, 10),
      isGoblet ? gobletMat : enterocyteMat
    );
    cell.position.set(px, py, 0.03);
    cell.rotation.z = rotZ;
    cell.userData.anatomyLabel = isGoblet
      ? 'Goblet Cell (Secretes Protective Mucin Barrier)'
      : 'Enterocyte with Brush-Border Microvilli (Lactase · Maltase · SGLT1)';
    villusMorphGroup.add(cell);

    // Golden Brush-Border Microvilli fringe on apical edge!
    if (!isGoblet) {
      const mv = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.042, 0.08), brushMat);
      const outDir = new THREE.Vector3(-Math.sin(rotZ), Math.cos(rotZ), 0);
      mv.position.set(px + outDir.x * 0.10, py + outDir.y * 0.10, 0.03);
      mv.rotation.z = rotZ;
      mv.userData.anatomyLabel = 'Microvilli Brush Border (Disaccharidases & Peptidases)';
      villusMorphGroup.add(mv);
    }
  }

  // Central Green LACTEAL (Lymphatic Capillary for Chylomicron Fat Absorption!)
  const lactealCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.15, 0.02),
    new THREE.Vector3(0, 0.55, 0.02),
    new THREE.Vector3(0, 1.38, 0.02),
  ]);
  const lactealMesh = new THREE.Mesh(new THREE.TubeGeometry(lactealCurve, 22, 0.082, 14, false), lactealMat);
  const lactealTip = new THREE.Mesh(new THREE.SphereGeometry(0.084, 14, 12), lactealMat);
  lactealTip.position.set(0, 1.38, 0.02);
  lactealMesh.userData.anatomyLabel = 'Central Lacteal (Lymphatic Vessel Absorbing Fat Chylomicrons → Thoracic Duct!)';
  villusMorphGroup.add(lactealMesh, lactealTip);

  // Arterial (Red) -> Capillary Loop -> Venous (Blue -> Hepatic Portal Vein!) Network around the Lacteal!
  const capArtCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, -0.16, 0.06),
    new THREE.Vector3(-0.26, 0.45, 0.12),
    new THREE.Vector3(-0.22, 1.15, 0.12),
    new THREE.Vector3(0.0, 1.50, 0.08),
  ]);
  const capVeinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 1.50, 0.08),
    new THREE.Vector3(0.22, 1.15, 0.12),
    new THREE.Vector3(0.26, 0.45, 0.12),
    new THREE.Vector3(0.34, -0.16, 0.06),
  ]);
  const capArt = new THREE.Mesh(new THREE.TubeGeometry(capArtCurve, 24, 0.036, 10, false), artMat);
  capArt.userData.anatomyLabel = 'Villus Arteriole (Oxygenated Blood Supply)';
  const capVein = new THREE.Mesh(new THREE.TubeGeometry(capVeinCurve, 24, 0.038, 10, false), veinMat);
  capVein.userData.anatomyLabel = 'Villus Venule → Hepatic Portal Vein (Glucose & Amino Acids!)';
  villusMorphGroup.add(capArt, capVein);

  // Animated Nutrient Absorption Particles:
  // 1) Cyan Glucose & Amino Acids entering Blood Capillary -> Portal Venule!
  // 2) Gold Fat Chylomicrons entering Central Green Lacteal!
  const glucDots = [];
  const fatDots = [];
  const glucMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const fatMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), glucMat);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), fatMat);
    villusMorphGroup.add(g, f);
    glucDots.push({ mesh: g, phase: i / 8 });
    fatDots.push({ mesh: f, phase: i / 8 });
  }

  // Clickable 3D Labels for Villus Lab (Upper labels mounted inside villusMorphGroup so they smoothly lower during Celiac Atrophy!)
  addPin(villusMorphGroup, 'Microvilli Brush Border (Enzymes)', [-0.88, 1.66, 0.14], '#eab308', 'Tiny apical membrane folds packed with Lactase, Maltase, Sucrase & SGLT1 co-transporters — destroyed in Celiac Disease!');
  addPin(villusMorphGroup, 'Enterocytes & Goblet Cells', [0.88, 1.56, 0.14], '#ec4899', 'Absorptive columnar cells (turn over every 3–5 days from Crypts of Lieberkühn!) + mucus-secreting Goblet cells.');
  addPin(villusMorphGroup, 'Central Lacteal (Fat → Lymph)', [0.02, 1.20, 0.24], '#16a34a', 'Blind-ended lymphatic capillary absorbing long-chain fatty acids packaged as Chylomicrons (bypasses liver via Thoracic Duct!).');
  addPin(villusMorphGroup, 'Blood Capillaries (Glucose/AA → Portal Vein)', [0.76, 0.56, 0.20], '#2563eb', 'Absorbs water-soluble Glucose, Galactose, Fructose & Amino Acids straight into the Hepatic Portal Vein to the Liver!');
  addPin(villusGroup, 'Submucosa & Crypts of Lieberkühn', [-0.78, -0.92, 0.16], '#dc2626', 'Stem cells in intestinal crypts divide continuously to replace shed enterocytes; Paneth cells secrete antimicrobial defensins.');

  // =========================================================================
  // SUB-MODE 3: LIVER FUNCTION, HEXAGONAL HEPATIC LOBULE & GREEN BILE PRODUCTION!
  // Real translucent NIH CT Liver + Magnified 3D Hepatic Lobule showing Counter-Current Flow:
  // Blood (Portal Vein + Hepatic Artery) flows INWARD -> Central Vein;
  // Emerald-Green Bile synthesized by Hepatocytes flows OUTWARD -> Portal Triad Bile Ducts -> Gallbladder!
  // =========================================================================
  const liverGroup = new THREE.Group();
  liverGroup.visible = false;
  root.add(liverGroup);

  const liverRealHolder = new THREE.Group();
  liverRealHolder.position.set(-1.18, 0.08, -0.15);
  liverGroup.add(liverRealHolder);

  let liverStreamStarted = false;
  const ensureLiverLoaded = () => {
    if (liverStreamStarted) return;
    liverStreamStarted = true;
    loadNihAlignedOrgan({
      url: NIH_ORGANS.liver.url,
      tr: null,
      dim: NIH_ORGANS.liver.dim,
      name: 'Liver — Real NIH Visible Human CT',
      materialFn: () =>
        new THREE.MeshPhysicalMaterial({
          color: 0x99332b,
          roughness: 0.36,
          clearcoat: 0.14,
          transparent: true,
          opacity: 0.68,
        }),
    })
      .then((model) => {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        const sc = 1.68 / Math.max(sz.x, sz.y, 0.001);
        model.scale.multiplyScalar(sc);
        model.updateMatrixWorld(true);
        const postBox = new THREE.Box3().setFromObject(model);
        const postCenter = new THREE.Vector3();
        postBox.getCenter(postCenter);
        model.position.sub(postCenter);
        liverRealHolder.add(model);
        state.loadedLiver = true;
      })
      .catch(() => {});
  };

  // Gross Emerald-Green Gallbladder & Biliary Tree emerging beneath Real NIH Liver -> Duodenum!
  const liverGb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 16), bileMat);
  liverGb.scale.set(0.78, 1.38, 0.78);
  liverGb.rotation.z = 0.36;
  liverGb.position.set(-1.38, -0.44, 0.24);
  liverGb.userData.anatomyLabel = 'Gallbladder (Concentrates Green Bile 10× — Squeezes via CCK!)';
  liverGroup.add(liverGb);

  const cbdCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.26, -0.26, 0.18),
    new THREE.Vector3(-1.05, -0.36, 0.16),
    new THREE.Vector3(-0.98, -0.68, 0.16),
    new THREE.Vector3(-0.88, -0.96, 0.16),
  ]);
  const cbdTube = new THREE.Mesh(new THREE.TubeGeometry(cbdCurve, 22, 0.036, 10, false), bileMat);
  cbdTube.userData.anatomyLabel = 'Common Bile Duct (Carries Bile Salts to Duodenum to Emulsify Fat!)';
  liverGroup.add(cbdTube);

  const cbdSquirts = [];
  for (let i = 0; i < 6; i++) {
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), bileDropMat);
    liverGroup.add(bd);
    cbdSquirts.push({ mesh: bd, phase: i / 6 });
  }

  // MAGNIFIED 3D HEXAGONAL HEPATIC LOBULE (Right side: x = +0.78 — Textbook Histology!)
  const lobuleGroup = new THREE.Group();
  lobuleGroup.position.set(0.78, 0.04, 0.05);
  lobuleGroup.rotation.x = 0.42;
  lobuleGroup.rotation.y = -0.22;
  liverGroup.add(lobuleGroup);

  // Hexagonal Hepatocyte Prism (semi-translucent reddish-brown liver plates!)
  const hexShape = new THREE.Shape();
  const hexR = 0.88;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * hexR;
    const y = Math.sin(a) * hexR;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
  }
  hexShape.closePath();
  const hexGeo = new THREE.ExtrudeGeometry(hexShape, { depth: 0.62, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  hexGeo.rotateX(Math.PI / 2);
  const lobulePrism = new THREE.Mesh(
    hexGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x9f3c35, roughness: 0.44, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  lobulePrism.position.y = 0.31;
  lobulePrism.userData.anatomyLabel = 'Hexagonal Hepatic Lobule (Functional Unit of the Liver — ~100,000 per Liver!)';
  lobuleGroup.add(lobulePrism);

  // Central Vein (Blue vertical vein at center of lobule draining to Hepatic Veins -> IVC!)
  const centralVein = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 20), veinMat);
  centralVein.position.y = 0.06;
  centralVein.userData.anatomyLabel = 'Central Vein (Drains Processed Blood → Hepatic Veins → IVC)';
  lobuleGroup.add(centralVein);

  // 6 Corner PORTAL TRIADS (Hepatic Artery [Red] + Portal Vein [Violet] + Bile Duct [Green]!) + Radial Sinusoids & Bile Canaliculi!
  const lobuleBloodParticles = [];
  const lobuleBileParticles = [];
  const portalVeinMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.32 });
  const bloodFlowDotMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(a) * (hexR + 0.07);
    const cz = -Math.sin(a) * (hexR + 0.07);

    // Portal Triad vessels at each corner!
    const pv = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.84, 12), portalVeinMat);
    pv.position.set(cx, 0.02, cz);
    pv.userData.anatomyLabel = 'Portal Vein Branch (75% of Liver Blood — Nutrient-Rich from Gut!)';

    const ha = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.84, 10), artMat);
    ha.position.set(cx + Math.cos(a + 0.4) * 0.08, 0.02, cz - Math.sin(a + 0.4) * 0.08);
    ha.userData.anatomyLabel = 'Hepatic Artery Branch (25% of Liver Blood — Oxygenated!)';

    const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.86, 10), bileMat);
    bd.position.set(cx + Math.cos(a - 0.4) * 0.08, 0.03, cz - Math.sin(a - 0.4) * 0.08);
    bd.userData.anatomyLabel = 'Portal Triad Bile Ductule (Collects Fresh Green Bile from Hepatocytes!)';

    lobuleGroup.add(pv, ha, bd);

    // Radial Blood Sinusoid (INWARD: Corner Portal Triad -> Central Vein!)
    const sinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.92, 0.34, cz * 0.92),
      new THREE.Vector3(cx * 0.50, 0.35, cz * 0.50),
      new THREE.Vector3(0, 0.34, 0),
    ]);
    lobuleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sinCurve, 12, 0.022, 8, false), portalMat));

    // Radial Green Bile Canaliculus (OUTWARD: Hepatocytes -> Corner Bile Duct!)
    const canCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx * 0.20, 0.38, cz * 0.20),
      new THREE.Vector3(cx * 0.58, 0.39, cz * 0.58),
      new THREE.Vector3(cx + Math.cos(a - 0.4) * 0.08, 0.38, cz - Math.sin(a - 0.4) * 0.08),
    ]);
    lobuleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(canCurve, 12, 0.014, 6, false), bileMat));

    // Animated INWARD blood dot & OUTWARD green bile droplet on every spoke!
    const bp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), bloodFlowDotMat);
    const gp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), bileDropMat);
    lobuleGroup.add(bp, gp);
    lobuleBloodParticles.push({ mesh: bp, curve: sinCurve, phase: i / 6 });
    lobuleBileParticles.push({ mesh: gp, curve: canCurve, phase: (i / 6 + 0.5) % 1 });
  }

  addPin(liverGroup, 'Real NIH CT Liver (CYP450 · Glycogen · Clotting)', [-1.25, 0.88, 0.16], '#dc2626', 'Synthesizes ~800 mL/day of green Bile, detoxifies drugs/alcohol (CYP450), converts NH₃ → Urea, stores Glycogen & makes Clotting Factors II, VII, IX, X!');
  addPin(liverGroup, 'Gallbladder & Common Bile Duct (CCK Squeeze!)', [-1.34, -0.78, 0.28], '#16a34a', 'Concentrates Liver Bile (Bile Salts + Bilirubin + Cholesterol); click "Fatty Meal (CCK)" below to contract the Gallbladder & squirt Bile into the Duodenum!');
  addPin(liverGroup, 'Hexagonal Hepatic Lobule (Counter-Current Flow!)', [0.78, 0.92, 0.16], '#b45309', 'Exam Favorite: Blood flows INWARD (Portal Triad → Sinusoids → Central Vein) while Hepatocytes pump GREEN BILE OUTWARD (Bile Canaliculi → Bile Ducts)!');
  addPin(liverGroup, 'Portal Triad (Artery · Portal Vein · Bile Duct)', [1.66, 0.14, 0.22], '#7c3aed', 'At every corner of a lobule: Red Hepatic Artery + Violet Portal Vein (from gut) + Green Bile Ductule.');
  addPin(liverGroup, 'Central Vein → Hepatic Veins → IVC', [0.78, -0.44, 0.26], '#2563eb', 'Collects detoxified, nutrient-balanced blood from radial sinusoids (lined by Kupffer macrophages!) and returns it to the Inferior Vena Cava.');

  // =========================================================================
  // SUB-MODE 4: KIDNEY FILTRATION, 3D NEPHRON & BLADDER MICTURITION!
  // Real NIH CT Left & Right Kidneys + Real NIH CT Bladder + Animated Urine Drops down Ureters +
  // Magnified 3D Nephron (Glomerulus -> PCT -> Loop of Henle -> DCT -> Collecting Duct) +
  // Interactive Hydration / ADH (Aquaporin-2) / Bladder Voiding Toggle!
  // =========================================================================
  const renalGroup = new THREE.Group();
  renalGroup.visible = false;
  root.add(renalGroup);

  const renalCcf = new THREE.Group();
  const RENAL_SCALE = 4.25;
  const RENAL_ORIGIN = new THREE.Vector3(-0.02, 0.14, -0.05);
  renalCcf.scale.setScalar(RENAL_SCALE);
  renalCcf.position.set(-0.72, 0.02, 0);
  renalGroup.add(renalCcf);

  let renalStreamStarted = false;
  const bladderMeshes = [];
  const ensureRenalLoaded = () => {
    if (renalStreamStarted) return;
    renalStreamStarted = true;

    const addRenalOrgan = (meta, label, colHex, op = 0.92, isBladder = false) => {
      loadNihAlignedOrgan({
        url: meta.url,
        tr: meta.tr,
        dim: meta.dim,
        name: label,
        materialFn: () =>
          new THREE.MeshPhysicalMaterial({
            color: colHex,
            roughness: 0.36,
            clearcoat: 0.16,
            transparent: op < 1,
            opacity: op,
            depthWrite: op >= 0.85,
          }),
      })
        .then((model) => {
          model.position.sub(RENAL_ORIGIN);
          renalCcf.add(model);
          if (isBladder) bladderMeshes.push(model);
          state.loadedRenal = true;
        })
        .catch(() => {});
    };

    addRenalOrgan(NIH_ORGANS.kidney_left, 'Left Kidney — ~1M Nephrons (NIH Visible Human CT)', 0xb54444, 0.92);
    addRenalOrgan(NIH_ORGANS.kidney_right, 'Right Kidney — Lower Under Liver (NIH CT)', 0xb54444, 0.92);
    addRenalOrgan(NIH_ORGANS.bladder, 'Urinary Bladder — Detrusor Muscle & Urothelium (NIH CT)', 0xc084fc, 0.44, true);
  };

  // Abdominal Aorta + IVC + Renal Arteries & Veins supplying BOTH real NIH Kidneys (in renalCcf!)
  const rPt = (x, y, z) => new THREE.Vector3(x - RENAL_ORIGIN.x, y - RENAL_ORIGIN.y, z - RENAL_ORIGIN.z);
  const aortaTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([rPt(0.0, 0.38, -0.045), rPt(0.0, 0.14, -0.045)]), 14, 0.012, 10, false),
    artMat
  );
  const ivcTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3([rPt(-0.022, 0.38, -0.038), rPt(-0.022, 0.14, -0.038)]), 14, 0.013, 10, false),
    veinMat
  );
  const renArtL = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([rPt(0.0, 0.29, -0.045), rPt(0.045, 0.295, -0.042)]), 10, 0.007, 8, false), artMat);
  const renArtR = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([rPt(0.0, 0.275, -0.045), rPt(-0.045, 0.275, -0.035)]), 10, 0.007, 8, false), artMat);
  renalCcf.add(aortaTube, ivcTube, renArtL, renArtR);

  // Paired Muscular Ureters connecting Real Kidney Hilums -> Real Urinary Bladder Trigone!
  const ureterMat = new THREE.MeshPhysicalMaterial({ color: 0xfde047, roughness: 0.34, transparent: true, opacity: 0.52, depthWrite: false });
  const ureterL = new THREE.CatmullRomCurve3([
    rPt(0.048, 0.285, -0.035),
    rPt(0.038, 0.18, -0.032),
    rPt(0.026, 0.09, -0.015),
    rPt(0.012, 0.028, 0.008),
  ]);
  const ureterR = new THREE.CatmullRomCurve3([
    rPt(-0.048, 0.268, -0.025),
    rPt(-0.044, 0.17, -0.025),
    rPt(-0.032, 0.09, -0.012),
    rPt(-0.020, 0.028, 0.008),
  ]);
  const uMeshL = new THREE.Mesh(new THREE.TubeGeometry(ureterL, 24, 0.0055, 8, false), ureterMat);
  const uMeshR = new THREE.Mesh(new THREE.TubeGeometry(ureterR, 24, 0.0055, 8, false), ureterMat);
  uMeshL.userData.anatomyLabel = 'Left Ureter (Peristalsis — 3 Stone Impaction Sites: UPJ, Pelvic Brim, UVJ!)';
  uMeshR.userData.anatomyLabel = 'Right Ureter';
  renalCcf.add(uMeshL, uMeshR);

  // Glowing Dynamic Urine Reservoir inside the translucent Real NIH Bladder + Urethra Voiding Stream!
  const urinePoolMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.3, roughness: 0.18, transparent: true, opacity: 0.72 });
  const bladderUrine = new THREE.Mesh(new THREE.SphereGeometry(0.025, 18, 14), urinePoolMat);
  bladderUrine.position.copy(rPt(-0.005, 0.028, 0.016));
  bladderUrine.userData.anatomyLabel = 'Stored Urine inside Urinary Bladder (400–600 mL Capacity)';
  renalCcf.add(bladderUrine);

  // Peristaltic Urine Drops traveling down BOTH Ureters & Voiding Drops exiting Urethra!
  const urineDropMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const ureterDrops = [];
  for (let i = 0; i < 10; i++) {
    const ud = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), urineDropMat);
    renalCcf.add(ud);
    ureterDrops.push({ mesh: ud, curve: i % 2 === 0 ? ureterL : ureterR, phase: (i % 5) / 5 });
  }
  const voidStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.085, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
  );
  voidStream.position.copy(rPt(-0.005, -0.028, 0.018));
  voidStream.visible = false;
  renalCcf.add(voidStream);

  // MAGNIFIED 3D NEPHRON (Right side: x = +0.92 — Glomerulus, Bowman's Capsule, PCT, Loop of Henle, DCT & Collecting Duct!)
  const nephronGroup = new THREE.Group();
  nephronGroup.position.set(0.95, 0.02, 0.06);
  renalGroup.add(nephronGroup);

  // Glomerulus Capillary Tuft (Red) nestled inside translucent Bowman's Capsule!
  const glomTuft = new THREE.Mesh(new THREE.TorusKnotGeometry(0.11, 0.032, 48, 8, 2, 3), artMat);
  glomTuft.position.set(-0.46, 0.62, 0);
  glomTuft.userData.anatomyLabel = 'Glomerulus (High-Pressure Capillary Filter — GFR ~125 mL/min!)';
  const bowmanCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 22, 16, 0, Math.PI * 1.65),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.18, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  bowmanCap.position.set(-0.46, 0.62, 0);
  bowmanCap.userData.anatomyLabel = 'Bowman\'s Capsule (Collects Protein-Free Glomerular Filtrate!)';
  nephronGroup.add(glomTuft, bowmanCap);

  // Continuous Nephron Tubule Path: PCT -> Descending Loop of Henle -> Ascending Loop -> DCT -> Collecting Duct!
  const nephronCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.56, 0), // Bowman exit
    new THREE.Vector3(-0.18, 0.72, 0.05), // PCT twist 1 (Reabsorbs 100% Glucose & Amino Acids + 65% Na+/H2O!)
    new THREE.Vector3(-0.05, 0.52, -0.04),
    new THREE.Vector3(-0.14, 0.24, 0.02),
    new THREE.Vector3(-0.14, -0.58, 0.0), // Thin Descending Loop of Henle (H2O reabsorbed!)
    new THREE.Vector3(0.02, -0.78, 0.0), // Hairpin Turn deep in Renal Medulla!
    new THREE.Vector3(0.18, -0.56, 0.0), // Thick Ascending Limb (NKCC2 pumps Na+/K+/2Cl- — Furosemide target!)
    new THREE.Vector3(0.18, 0.26, 0.0),
    new THREE.Vector3(0.32, 0.58, 0.04), // Distal Convoluted Tubule (Thiazide target!)
    new THREE.Vector3(0.48, 0.46, 0.0), // Joins Collecting Duct!
    new THREE.Vector3(0.48, -0.82, 0.0), // Collecting Duct (ADH inserts Aquaporin-2 water channels!)
  ]);
  const nephronTube = new THREE.Mesh(
    new THREE.TubeGeometry(nephronCurve, 72, 0.048, 12, false),
    new THREE.MeshPhysicalMaterial({ color: 0xfde68a, roughness: 0.34, transparent: true, opacity: 0.72 })
  );
  nephronTube.userData.anatomyLabel = 'Nephron Tubule (PCT → Loop of Henle → DCT → Collecting Duct)';
  nephronGroup.add(nephronTube);

  // Animated Filtrate Drops traveling through the Nephron + Blue H2O Reabsorption Drops jumping out of Collecting Duct under ADH!
  const nephronDots = [];
  const adhWaterDrops = [];
  const waterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let i = 0; i < 10; i++) {
    const nd = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), urineDropMat);
    nephronGroup.add(nd);
    nephronDots.push({ mesh: nd, phase: i / 10 });
  }
  for (let i = 0; i < 6; i++) {
    const wd = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), waterMat);
    nephronGroup.add(wd);
    adhWaterDrops.push({ mesh: wd, phase: i / 6, yBase: 0.35 - i * 0.18 });
  }

  addPin(renalGroup, 'Real NIH CT Kidneys (180 L/day GFR)', [-0.74, 0.94, 0.16], '#dc2626', 'Filter 180 L/day of plasma down to ~1.5 L/day of urine; secrete Renin (BP), Erythropoietin (RBCs) & active Vitamin D!');
  addPin(renalGroup, 'Ureters (Peristalsis → 3 Stone Sites)', [-1.06, 0.10, 0.16], '#eab308', 'Muscular tubes carrying urine into the bladder; kidney stones lodge at (1) UPJ, (2) Pelvic Brim, or (3) UVJ!');
  addPin(renalGroup, 'Real NIH CT Bladder (Detrusor & Sphincters)', [-0.74, -0.78, 0.22], '#9333ea', 'Stores 400–600 mL urine at low pressure; Parasympathetic S2–S4 contracts Detrusor & relaxes internal sphincter during voiding!');
  addPin(renalGroup, 'Glomerulus & PCT (100% Glucose Reabsorbed)', [0.58, 0.96, 0.16], '#ef4444', 'Glomerulus filters blood plasma; Proximal Convoluted Tubule reabsorbs 100% of Glucose & Amino Acids + 65% of Na⁺/water!');
  addPin(renalGroup, 'Loop of Henle (Counter-Current Multiplier)', [0.96, -0.86, 0.16], '#d97706', 'Descending limb reabsorbs water; Thick Ascending Limb pumps Na⁺/K⁺/2Cl⁻ via NKCC2 (blocked by Loop Diuretics like Furosemide!).');
  addPin(renalGroup, 'Collecting Duct & ADH (Aquaporin-2)', [1.56, 0.14, 0.18], '#0284c7', 'Toggle "Dehydrated (High ADH)" below to watch ADH insert Aquaporin-2 channels pulling cyan H₂O back into blood to concentrate urine!');

  const getActiveStage = (p) => {
    for (let i = GI_STAGES.length - 1; i >= 0; i--) {
      if (p >= GI_STAGES[i].tStart) return GI_STAGES[i];
    }
    return GI_STAGES[0];
  };

  const setParams = (params) => {
    if (params.subMode) {
      state.subMode = params.subMode;
      giGroup.visible = state.subMode === 'gi_tract';
      villusGroup.visible = state.subMode === 'villus_micro';
      liverGroup.visible = state.subMode === 'liver_bile';
      renalGroup.visible = state.subMode === 'renal_urinary';
    }
    if (typeof params.playing === 'boolean') state.playing = params.playing;
    if (typeof params.progress === 'number') state.progress = THREE.MathUtils.clamp(params.progress, 0, 0.999);
    if (typeof params.stageIdx === 'number') {
      const st = GI_STAGES[params.stageIdx];
      if (st) state.progress = st.tStart + 0.02;
    }
    if (typeof params.celiacAtrophy === 'boolean') state.celiacAtrophy = params.celiacAtrophy;
    if (typeof params.cckMeal === 'boolean') state.cckMeal = params.cckMeal;
    if (params.renalMode) state.renalMode = params.renalMode;
  };

  const update = (time, dt) => {
    if (giGroup.visible) {
      if (!giStreamStarted) ensureGiLoaded();
      if (giLoadRing.visible) giLoadRing.rotation.z = time * 2.4;

      if (state.playing) {
        state.progress = (state.progress + dt * 0.055 * state.speed) % 1.0;
      }

      const p = state.progress;
      const st = getActiveStage(p);
      giFullCurve.getPointAt(p, bolusGroup.position);
      bolusMat.color.setHex(st.color);
      // Smoothly fade in at esophagus top & fade out cleanly inside rectum so bolus never "drops out" awkwardly!
      const edgeFade = p < 0.03 ? p / 0.03 : p > 0.95 ? Math.max(0, (1 - p) / 0.05) : 1.0;
      bolusMat.opacity = edgeFade;
      bolusHaloMat.opacity = 0.85 * edgeFade;
      bolusGroup.scale.setScalar(0.85 + edgeFade * 0.15);
      bolusHalo.rotation.z = time * 2.8;
      bolusHalo.scale.setScalar(1.0 + Math.sin(time * 6) * 0.14);

      // Stage 1: Peristaltic contraction ring along Esophagus
      periRing.visible = p < 0.18;
      if (periRing.visible) {
        const ep = THREE.MathUtils.clamp(p / 0.17, 0.02, 0.98);
        esophCurve.getPointAt(ep, periRing.position);
        const tang = esophCurve.getTangentAt(ep);
        periRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tang.normalize());
      }

      // Stage 2: Gastric acid churning pulse
      const inStomach = p >= 0.15 && p <= 0.36;
      acidPool.scale.set(
        1.25 + (inStomach ? Math.sin(time * 7) * 0.09 : 0),
        0.9 + (inStomach ? Math.cos(time * 7) * 0.07 : 0),
        0.78
      );

      // Stage 3: Green Bile & Cyan Pancreatic Enzyme droplets squirt actively into Duodenum!
      const bileSpeed = p >= 0.30 && p <= 0.56 ? 0.65 : 0.18;
      bileDrops.forEach((d) => {
        d.phase = (d.phase + dt * bileSpeed) % 1.0;
        bileDuctCurve.getPointAt(d.phase, d.mesh.position);
        d.mesh.scale.setScalar(p >= 0.30 && p <= 0.56 ? 1.25 : 0.75);
      });
      pancDrops.forEach((d) => {
        d.phase = (d.phase + dt * bileSpeed) % 1.0;
        pancDuctCurve.getPointAt(d.phase, d.mesh.position);
        d.mesh.scale.setScalar(p >= 0.30 && p <= 0.56 ? 1.25 : 0.75);
      });

      // Stage 4: Golden absorbed nutrients surge up the Hepatic Portal Vein -> Real NIH Liver!
      const nutSpeed = p >= 0.46 && p <= 0.80 ? 0.58 : 0.16;
      portalNutrients.forEach((n) => {
        n.phase = (n.phase + dt * nutSpeed) % 1.0;
        portalCurve.getPointAt(n.phase, n.mesh.position);
        n.mesh.scale.setScalar(p >= 0.46 && p <= 0.80 ? 1.28 : 0.72);
      });
    }

    if (villusGroup.visible) {
      // Smooth morphological transition: Healthy tall villi (scaleY=1.0) vs Celiac Villous Atrophy (flattened 0.24!)
      const targetY = state.celiacAtrophy ? 0.24 : 1.0;
      villusMorphGroup.scale.y = THREE.MathUtils.lerp(villusMorphGroup.scale.y, targetY, Math.min(1, dt * 5));

      // Absorption slows dramatically when villi are flattened in Celiac disease!
      const absSpeed = state.celiacAtrophy ? 0.12 : 0.42;
      glucDots.forEach((d) => {
        d.phase = (d.phase + dt * absSpeed) % 1.0;
        capVeinCurve.getPointAt(d.phase, d.mesh.position);
      });
      fatDots.forEach((d) => {
        d.phase = (d.phase + dt * absSpeed) % 1.0;
        lactealCurve.getPointAt(1.0 - d.phase, d.mesh.position);
        d.mesh.position.z += 0.04;
      });
    }

    if (liverGroup.visible) {
      if (!liverStreamStarted) ensureLiverLoaded();
      // Gallbladder contracts smoothly when Fatty Meal (CCK) is active!
      const sq = state.cckMeal ? 0.78 + Math.sin(time * 5) * 0.06 : 1.0;
      liverGb.scale.set(0.78 * sq, 1.38 * sq, 0.78 * sq);

      const bileRate = state.cckMeal ? 0.75 : 0.26;
      cbdSquirts.forEach((d) => {
        d.phase = (d.phase + dt * bileRate) % 1.0;
        cbdCurve.getPointAt(d.phase, d.mesh.position);
        d.mesh.scale.setScalar(state.cckMeal ? 1.35 : 0.85);
      });

      // Counter-current Lobule Flow: Blood INWARD to Central Vein & Green Bile OUTWARD to Portal Triads!
      lobuleBloodParticles.forEach((p) => {
        p.phase = (p.phase + dt * 0.34) % 1.0;
        p.curve.getPointAt(p.phase, p.mesh.position);
      });
      lobuleBileParticles.forEach((p) => {
        p.phase = (p.phase + dt * (state.cckMeal ? 0.56 : 0.30)) % 1.0;
        p.curve.getPointAt(p.phase, p.mesh.position);
      });
    }

    if (renalGroup.visible) {
      if (!renalStreamStarted) ensureRenalLoaded();
      const isAdh = state.renalMode === 'adh_dehydrated';
      const isVoid = state.renalMode === 'voiding';

      // Urine color darkens to concentrated deep amber under High ADH!
      const uColor = isAdh ? 0xd97706 : 0xfde047;
      urinePoolMat.color.setHex(uColor);
      urineDropMat.color.setHex(uColor);

      // Bladder fill animation: fills steadily during normal/ADH, empties actively during Voiding (Detrusor contraction)!
      if (isVoid) {
        state.bladderFill = Math.max(0.18, state.bladderFill - dt * 0.36);
        if (state.bladderFill <= 0.19) state.bladderFill = 0.95; // cycle smoothly for continuous teaching!
      } else {
        state.bladderFill = 0.45 + ((Math.sin(time * 0.8) + 1) * 0.5) * (isAdh ? 0.22 : 0.48);
      }
      bladderUrine.scale.setScalar(0.55 + state.bladderFill * 0.65);
      voidStream.visible = isVoid;

      const uRate = isAdh ? 0.22 : 0.48;
      ureterDrops.forEach((d) => {
        d.phase = (d.phase + dt * uRate) % 1.0;
        d.curve.getPointAt(d.phase, d.mesh.position);
      });

      nephronDots.forEach((d) => {
        d.phase = (d.phase + dt * 0.32) % 1.0;
        nephronCurve.getPointAt(d.phase, d.mesh.position);
      });

      // Cyan H2O molecules visibly pulled OUT of Collecting Duct into blood when Dehydrated (High ADH / Aquaporin-2)!
      adhWaterDrops.forEach((w) => {
        w.mesh.visible = isAdh;
        if (isAdh) {
          w.phase = (w.phase + dt * 0.55) % 1.0;
          w.mesh.position.set(0.52 + w.phase * 0.34, w.yBase, 0.04);
        }
      });
    }
  };

  const getTelemetry = () => {
    if (state.subMode === 'liver_bile') {
      return {
        subMode: 'liver_bile',
        stageLabel: state.cckMeal ? '🍔 CCK Active · Gallbladder Contracting & Squirting Bile!' : '🟢 Baseline Bile Synthesis (~800 mL/day) · Counter-Current Lobule',
        enzymes: 'CYP450 Detox · Bile Salts + Bilirubin · Albumin & Clotting Factors II·VII·IX·X',
        cckMeal: state.cckMeal,
      };
    }
    if (state.subMode === 'renal_urinary') {
      const lbl =
        state.renalMode === 'adh_dehydrated'
          ? '🏜️ High ADH (Aquaporin-2 Open!) · Concentrated Dark Urine'
          : state.renalMode === 'voiding'
          ? '🚽 Micturition (Parasympathetic S2–S4) · Detrusor Contracting!'
          : '💧 Normal Filtration (GFR 125 mL/min) · Bladder Filling';
      return {
        subMode: 'renal_urinary',
        stageLabel: lbl,
        enzymes: 'Renin (RAAS BP) · Erythropoietin (EPO) · 1α-Hydroxylase (Active Vit D)',
        renalMode: state.renalMode,
      };
    }
    if (state.subMode === 'villus_micro') {
      return {
        subMode: 'villus_micro',
        stageLabel: state.celiacAtrophy
          ? '⚠️ Celiac Villous Atrophy · Flattened Villi & Malabsorption!'
          : '✅ Healthy Brush Border (~600× Area) · Glucose → Blood · Fat → Lacteal',
        celiacAtrophy: state.celiacAtrophy,
      };
    }
    const st = getActiveStage(state.progress);
    return {
      subMode: state.subMode,
      stageId: st.id,
      stageLabel: `${st.organ} · ${st.ph}`,
      enzymes: st.enzymes,
      action: st.action,
      progressPct: Math.round(state.progress * 100),
      celiacAtrophy: state.celiacAtrophy,
    };
  };

  const getCameraForSubMode = (sub) => {
    if (sub === 'villus_micro') return { pos: [0.22, 0.28, 4.75], target: [0.0, 0.0, 0] };
    if (sub === 'liver_bile') return { pos: [-0.04, 0.24, 5.65], target: [-0.06, 0.02, 0] };
    if (sub === 'renal_urinary') return { pos: [0.12, 0.16, 4.95], target: [0.08, 0.04, 0] };
    return { pos: [0.18, 0.12, 4.75], target: [0.02, 0.06, 0] };
  };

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
