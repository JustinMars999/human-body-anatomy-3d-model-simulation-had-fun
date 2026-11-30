import * as THREE from 'three';

/**
 * Clean, non-graphic, textbook-diagrammatic 3D educational schematic of
 * Male Circumcision (Before vs. After & 4-Step Clinical Process)
 * designed for Foundation in Medicine / clinical study.
 */
export function buildClinicalLab() {
  const root = new THREE.Group();
  root.name = 'ClinicalLabRoot';

  const state = {
    view: 'before', // 'before' | 'after' | 'step1' | 'step2' | 'step3' | 'step4'
    crossSection: true,
  };

  // Stylized clean textbook colors (non-graphic schematic diagram style)
  const tissueInnerMat = new THREE.MeshStandardMaterial({
    color: 0xd8a39d,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const glansMat = new THREE.MeshStandardMaterial({
    color: 0xc97b84,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });
  const foreskinMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b89c,
    roughness: 0.4,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const urethraMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.35,
  });
  const clampMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    metalness: 0.65,
    roughness: 0.22,
  });
  const antisepticMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const sutureMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0x713f12,
    roughness: 0.3,
  });

  // Main horizontal anatomical schematic group (Left = Base/Shaft, Right = Distal Tip/Glans)
  const modelGroup = new THREE.Group();
  modelGroup.position.set(-0.2, 0.05, 0);
  root.add(modelGroup);

  // 1. Inner Shaft Corpus (Clean cylindrical diagram)
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 1.45, 28, 1, false, 0, Math.PI * 1.45),
    tissueInnerMat
  );
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.set(-0.25, 0, 0);
  modelGroup.add(shaft);

  // 2. Central Urethral Canal (schematic blue tube inside cutaway)
  const urethra = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.02, 16), urethraMat);
  urethra.rotation.z = -Math.PI / 2;
  urethra.position.set(0.06, -0.02, 0);
  modelGroup.add(urethra);

  // 3. Glans (Distal tip — rounded anatomical dome)
  const glans = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 22), glansMat);
  glans.scale.set(1.22, 0.96, 0.96);
  glans.position.set(0.68, 0, 0);
  modelGroup.add(glans);

  // Corona ridge (anatomical boundary ring between shaft and glans)
  const corona = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.04, 12, 28), glansMat);
  corona.rotation.y = Math.PI / 2;
  corona.position.set(0.42, 0, 0);
  modelGroup.add(corona);

  // 4. Outer Shaft Skin (remains intact before & after)
  const shaftSkin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.37, 0.385, 1.42, 28, 1, true, 0, Math.PI * 1.38),
    foreskinMat
  );
  shaftSkin.rotation.z = -Math.PI / 2;
  shaftSkin.position.set(-0.28, 0, 0);
  modelGroup.add(shaftSkin);

  // 5. Prepuce / Foreskin Fold (Animated: covers glans in 'before', retracted in 'step2', removed in 'after'!)
  const prepuceGroup = new THREE.Group();
  const prepuceOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.41, 0.86, 28, 1, true, 0, Math.PI * 1.38),
    foreskinMat
  );
  prepuceOuter.rotation.z = -Math.PI / 2;
  prepuceOuter.position.set(0.78, 0, 0);

  const prepuceTipRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.055, 12, 24, Math.PI * 1.38),
    foreskinMat
  );
  prepuceTipRing.rotation.y = Math.PI / 2;
  prepuceTipRing.position.set(1.2, 0, 0);
  prepuceGroup.add(prepuceOuter, prepuceTipRing);
  modelGroup.add(prepuceGroup);

  // 6. Step 1 Visual: Sterile Antiseptic & Numbing Field Aura (Cyan halo)
  const sterileField = new THREE.Mesh(new THREE.SphereGeometry(1.18, 24, 20), antisepticMat);
  sterileField.scale.set(1.25, 0.72, 0.72);
  sterileField.position.set(0.35, 0, 0);
  sterileField.visible = false;
  modelGroup.add(sterileField);

  // 7. Step 2–3 Visual: Protective Surgical Clamp / Ring Guide (e.g., Plastibell / Gomco schematic ring)
  const clampGroup = new THREE.Group();
  const clampRing = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.045, 12, 32), clampMat);
  clampRing.rotation.y = Math.PI / 2;
  clampRing.position.set(0.44, 0, 0);
  const clampHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 10), clampMat);
  clampHandle.position.set(0.44, 0.72, 0);
  clampGroup.add(clampRing, clampHandle);
  clampGroup.visible = false;
  modelGroup.add(clampGroup);

  // 8. Step 4 / After Visual: Clean Dissolvable Suture / Healing Margin Ring behind Corona
  const sutureRing = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.022), sutureMat);
    stitch.position.set(0.36, Math.cos(angle) * 0.37, Math.sin(angle) * 0.37);
    stitch.rotation.x = angle;
    sutureRing.add(stitch);
  }
  sutureRing.visible = false;
  modelGroup.add(sutureRing);

  // Smooth animation targets
  let targetPrepuceX = 0;
  let targetPrepuceScaleX = 1;
  let targetPrepuceOpacity = 0.88;

  const applyView = () => {
    sterileField.visible = false;
    clampGroup.visible = false;
    sutureRing.visible = false;

    switch (state.view) {
      case 'before':
        targetPrepuceX = 0.0;
        targetPrepuceScaleX = 1.0;
        targetPrepuceOpacity = 0.88;
        break;
      case 'step1': // Cleaning & Local Anesthesia
        targetPrepuceX = 0.0;
        targetPrepuceScaleX = 1.0;
        targetPrepuceOpacity = 0.88;
        sterileField.visible = true;
        break;
      case 'step2': // Measuring & Gentle Separation / Marking
        targetPrepuceX = -0.18;
        targetPrepuceScaleX = 0.85;
        targetPrepuceOpacity = 0.68;
        clampGroup.visible = true;
        break;
      case 'step3': // Protective Clamp / Ring & Removal
        targetPrepuceX = 0.32;
        targetPrepuceScaleX = 0.45;
        targetPrepuceOpacity = 0.32;
        clampGroup.visible = true;
        break;
      case 'step4': // Dissolvable Sutures & Healing
        targetPrepuceX = 0.0;
        targetPrepuceScaleX = 0.01;
        targetPrepuceOpacity = 0.0;
        sutureRing.visible = true;
        break;
      case 'after': // Healed Result (Glans uncovered, clean margin)
        targetPrepuceX = 0.0;
        targetPrepuceScaleX = 0.01;
        targetPrepuceOpacity = 0.0;
        sutureRing.visible = false;
        break;
      default:
        break;
    }
  };

  applyView();

  const setParams = (params) => {
    if (params.view) {
      state.view = params.view;
      applyView();
    }
  };

  const update = (time, dt) => {
    const lerpSpeed = Math.min(1, dt * 6);
    prepuceGroup.position.x = THREE.MathUtils.lerp(prepuceGroup.position.x, targetPrepuceX, lerpSpeed);
    prepuceGroup.scale.x = THREE.MathUtils.lerp(prepuceGroup.scale.x, targetPrepuceScaleX, lerpSpeed);
    foreskinMat.opacity = THREE.MathUtils.lerp(foreskinMat.opacity, targetPrepuceOpacity, lerpSpeed);
    prepuceGroup.visible = foreskinMat.opacity > 0.03;

    if (sterileField.visible) {
      antisepticMat.opacity = 0.14 + Math.sin(time * 3) * 0.08;
    }
    if (clampGroup.visible) {
      clampRing.scale.setScalar(1 + Math.sin(time * 3.5) * 0.03);
    }
  };

  const getTelemetry = () => ({ view: state.view });

  return {
    root,
    update,
    setParams,
    getTelemetry,
    defaultCamera: { pos: [0.35, 0.55, 3.4], target: [0.15, 0.05, 0] },
  };
}
