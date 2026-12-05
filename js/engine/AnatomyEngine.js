import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildRealBodyAtlas } from './builders/buildRealBodyAtlas.js?v=20';
import { buildBloodFlowLab } from './builders/buildBloodFlowLab.js?v=29';
import { buildMuscleBoneLab } from './builders/buildMuscleBoneLab.js?v=25';
import { buildChemicalLab } from './builders/buildChemicalLab.js?v=25';
import { buildDigestiveLab } from './builders/buildDigestiveLab.js?v=25';
import { buildEndocrineImmuneLab } from './builders/buildEndocrineImmuneLab.js?v=31';
import { buildEmbryologyLab } from './builders/buildEmbryologyLab.js?v=27';
import { buildSpermatogenesisLab } from './builders/buildSpermatogenesisLab.js?v=26';
import { buildNailHairLab } from './builders/buildNailHairLab.js?v=33';
import { buildSurgicalCircumcisionLab } from './builders/buildSurgicalCircumcisionLab.js?v=25';
import { buildSkinHandLab } from './builders/buildSkinHandLab.js?v=25';
import { buildBoneSkeletonLab } from './builders/buildBoneSkeletonLab.js?v=25';
import { buildNervousSystemLab } from './builders/buildNervousSystemLab.js?v=25';
import { setLabelsVisible } from './labels.js?v=14';

export class AnatomyEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.mode = 'atlas';
    this.physioSub = 'muscle';
    this.skinHandView = 'default'; // 'default' | 'embryology' | 'spermatogenesis'
    this.selectedOrganId = null;
    this.selectedSubmeshName = null;
    this.hoveredOrganId = null;
    this.showLabels = true;
    this.camAnim = null;

    this._initScene();
    this._initModules();
    this._bindEvents();
    this._startLoop();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.02, 45);
    this.camera.position.set(0.12, 0.3, 1.85);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.domElement.style.touchAction = 'none'; // Smooth 360° touch/trackpad drag!
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    // 3D CSS2D Overlay Renderer for crisp clickable anatomical labels!
    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.labelRenderer.domElement.style.zIndex = '5';
    this.container.appendChild(this.labelRenderer.domElement);

    // Full unconstrained 360° OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.rotateSpeed = 1.0;
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
    this.controls.minPolarAngle = 0.05;
    this.controls.maxPolarAngle = Math.PI - 0.05;
    this.controls.minDistance = 0.22;
    this.controls.maxDistance = 8.0;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 2.0;
    this.controls.target.set(-0.02, 0.16, -0.02);

    // Clinical Studio Lighting
    this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 1.2);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    this.keyLight.position.set(2.8, 3.8, 3.6);
    this.scene.add(this.keyLight);
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    this.rimLight.position.set(-3.0, 2.2, -3.2);
    this.scene.add(this.rimLight);
    this.fillLight = new THREE.DirectionalLight(0xfee2e2, 0.48);
    this.fillLight.position.set(-2.2, -1.6, 2.0);
    this.scene.add(this.fillLight);

    // Illuminated Circular Medical Studio Stage
    this.stageGroup = new THREE.Group();
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.5, 64),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.34, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
    );
    ringInner.rotation.x = -Math.PI / 2;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 64),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.08, side: THREE.DoubleSide })
    );
    disc.rotation.x = -Math.PI / 2;
    this.stageGroup.add(ringOuter, ringInner, disc);
    this.stageGroup.position.set(0, -0.88, -0.05);
    this.scene.add(this.stageGroup);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.hoveredModuleMesh = null;
  }

  _initModules() {
    const onPinInfo = (title, fn) => {
      if (this.callbacks.onPinInfo) this.callbacks.onPinInfo(title, fn);
    };

    this.atlasMod = buildRealBodyAtlas({
      onLoadProgress: (info) => this.callbacks.onLoadProgress && this.callbacks.onLoadProgress(info),
      onPinClick: (organId, sub) => this.selectOrgan(organId, sub, true),
      onSubLabelClick: (organId, subName, fn) => {
        this.selectOrgan(organId, subName, false);
        onPinInfo(`${subName}`, fn);
      },
    });
    this.surgicalMod = buildSurgicalCircumcisionLab(onPinInfo);
    this.skinHandMod = buildSkinHandLab(onPinInfo);
    this.boneMod = buildBoneSkeletonLab(onPinInfo);
    this.bloodMod = buildBloodFlowLab(onPinInfo);
    this.nervousMod = buildNervousSystemLab(onPinInfo);
    this.muscleMod = buildMuscleBoneLab(onPinInfo);
    this.chemMod = buildChemicalLab(onPinInfo);
    this.digestMod = buildDigestiveLab(onPinInfo);
    this.endoImmMod = buildEndocrineImmuneLab(onPinInfo);
    this.embryoMod = buildEmbryologyLab(onPinInfo);
    this.spermMod = buildSpermatogenesisLab(onPinInfo);
    this.nailHairMod = buildNailHairLab(onPinInfo);

    [this.atlasMod, this.boneMod, this.surgicalMod, this.skinHandMod, this.bloodMod, this.nervousMod, this.muscleMod, this.chemMod, this.digestMod, this.endoImmMod, this.embryoMod, this.spermMod, this.nailHairMod].forEach((m) => {
      m.root.visible = false;
      this.scene.add(m.root);
    });
    this.atlasMod.root.visible = true;
  }

  setTheme(theme) {
    const isDark = theme === 'dark';
    this.hemiLight.intensity = isDark ? 0.95 : 1.25;
    this.keyLight.intensity = isDark ? 1.45 : 1.35;
  }

  setAutoRotate(enabled) {
    this.controls.autoRotate = enabled;
  }

  /**
   * Smooth 360° manual turntable rotation slider (0°–360°) around current target!
   */
  setTurntableAngle(deg) {
    this.camAnim = null;
    const target = this.controls.target;
    const offset = new THREE.Vector3().subVectors(this.camera.position, target);
    const radiusXZ = Math.max(0.25, Math.hypot(offset.x, offset.z));
    const rad = THREE.MathUtils.degToRad(deg);
    this.camera.position.set(target.x + Math.sin(rad) * radiusXZ, this.camera.position.y, target.z + Math.cos(rad) * radiusXZ);
    this.controls.update();
  }

  setShowLabels(show) {
    this.showLabels = show;
    this.atlasMod.setShowLabels(show);
    [this.boneMod, this.surgicalMod, this.skinHandMod, this.bloodMod, this.nervousMod, this.muscleMod, this.chemMod, this.digestMod, this.endoImmMod, this.embryoMod, this.spermMod, this.nailHairMod].forEach((m) => {
      setLabelsVisible(m.root, show);
    });
    this._syncActiveLabelVisibility();
  }

  _syncActiveLabelVisibility() {
    const isQuiz = this.mode === 'quiz';
    const visibleMap = [
      [this.atlasMod.root, (this.mode === 'atlas' || isQuiz) && !isQuiz && this.showLabels],
      [this.boneMod.root, this.mode === 'skeleton' && this.showLabels],
      [this.surgicalMod.root, this.mode === 'surgical' && this.showLabels],
      [this.skinHandMod.root, this.mode === 'skin_hand' && this.skinHandView === 'default' && this.showLabels],
      [this.embryoMod.root, this.mode === 'skin_hand' && this.skinHandView === 'embryology' && this.showLabels],
      [this.spermMod.root, this.mode === 'skin_hand' && this.skinHandView === 'spermatogenesis' && this.showLabels],
      [this.nailHairMod.root, this.mode === 'skin_hand' && this.skinHandView === 'nail_hair' && this.showLabels],
      [this.bloodMod.root, this.mode === 'blood' && this.showLabels],
      [this.nervousMod.root, this.mode === 'nervous' && this.showLabels],
      [this.muscleMod.root, this.mode === 'physio' && this.physioSub === 'muscle' && this.showLabels],
      [this.chemMod.root, this.mode === 'physio' && this.physioSub === 'chemical' && this.showLabels],
      [this.digestMod.root, this.mode === 'physio' && this.physioSub === 'digestive' && this.showLabels],
      [this.endoImmMod.root, this.mode === 'physio' && this.physioSub === 'endo_immune' && this.showLabels],
    ];
    visibleMap.forEach(([r, vis]) => {
      if (r === this.atlasMod.root) {
        this.atlasMod.setQuizMode(isQuiz);
        this.atlasMod.setShowLabels(this.showLabels && (this.mode === 'atlas'));
      } else {
        setLabelsVisible(r, vis);
      }
    });
  }

  setSkinHandView(view) {
    this.skinHandView = view || 'default';
    if (this.mode === 'skin_hand') {
      this.skinHandMod.root.visible = this.skinHandView === 'default';
      this.embryoMod.root.visible = this.skinHandView === 'embryology';
      this.spermMod.root.visible = this.skinHandView === 'spermatogenesis';
      this.nailHairMod.root.visible = this.skinHandView === 'nail_hair';
      this._syncActiveLabelVisibility();
      const active = this._getActiveModule();
      if (active?.defaultCamera) this.flyTo(active.defaultCamera.pos, active.defaultCamera.target, 0.45);
    }
  }

  setEmbryoView(enabled) {
    this.setSkinHandView(enabled ? 'embryology' : 'default');
  }

  setMode(newMode) {
    this.mode = newMode;
    const isAtlasLike = newMode === 'atlas' || newMode === 'quiz';

    this.atlasMod.root.visible = isAtlasLike;
    this.stageGroup.visible = isAtlasLike;
    this.boneMod.root.visible = newMode === 'skeleton';
    this.surgicalMod.root.visible = newMode === 'surgical';
    this.skinHandMod.root.visible = newMode === 'skin_hand' && this.skinHandView === 'default';
    this.embryoMod.root.visible = newMode === 'skin_hand' && this.skinHandView === 'embryology';
    this.spermMod.root.visible = newMode === 'skin_hand' && this.skinHandView === 'spermatogenesis';
    this.nailHairMod.root.visible = newMode === 'skin_hand' && this.skinHandView === 'nail_hair';
    this.bloodMod.root.visible = newMode === 'blood';
    this.nervousMod.root.visible = newMode === 'nervous';
    this.muscleMod.root.visible = newMode === 'physio' && this.physioSub === 'muscle';
    this.chemMod.root.visible = newMode === 'physio' && this.physioSub === 'chemical';
    this.digestMod.root.visible = newMode === 'physio' && this.physioSub === 'digestive';
    this.endoImmMod.root.visible = newMode === 'physio' && this.physioSub === 'endo_immune';

    this._syncActiveLabelVisibility();

    const active = this._getActiveModule();
    if (active && active.defaultCamera) {
      this.flyTo(active.defaultCamera.pos, active.defaultCamera.target);
    }
    if (newMode !== 'atlas') {
      this.selectOrgan(null, null, false);
    }
  }

  setPhysioSub(sub) {
    this.physioSub = sub;
    if (this.mode === 'physio') {
      this.muscleMod.root.visible = sub === 'muscle';
      this.chemMod.root.visible = sub === 'chemical';
      this.digestMod.root.visible = sub === 'digestive';
      this.endoImmMod.root.visible = sub === 'endo_immune';
      this._syncActiveLabelVisibility();
      const active = this._getActiveModule();
      if (active?.defaultCamera) this.flyTo(active.defaultCamera.pos, active.defaultCamera.target);
    }
  }

  _getActiveModule() {
    if (this.mode === 'atlas' || this.mode === 'quiz') return this.atlasMod;
    if (this.mode === 'skeleton') return this.boneMod;
    if (this.mode === 'surgical') return this.surgicalMod;
    if (this.mode === 'skin_hand') {
      if (this.skinHandView === 'embryology') return this.embryoMod;
      if (this.skinHandView === 'spermatogenesis') return this.spermMod;
      if (this.skinHandView === 'nail_hair') return this.nailHairMod;
      return this.skinHandMod;
    }
    if (this.mode === 'blood') return this.bloodMod;
    if (this.mode === 'nervous') return this.nervousMod;
    if (this.mode === 'physio') {
      if (this.physioSub === 'digestive') return this.digestMod;
      if (this.physioSub === 'endo_immune') return this.endoImmMod;
      return this.physioSub === 'muscle' ? this.muscleMod : this.chemMod;
    }
    return this.atlasMod;
  }

  flyTo(posArr, targetArr, duration = 0.6) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos: new THREE.Vector3(...posArr),
      startTarget: this.controls.target.clone(),
      endTarget: new THREE.Vector3(...targetArr),
      elapsed: 0,
      duration,
    };
  }

  setCameraPreset(preset) {
    if (this.mode === 'blood' && preset === 'heart') {
      this.flyTo(this.bloodMod.heartCamera.pos, this.bloodMod.heartCamera.target);
      return;
    }
    if (this.mode === 'blood' && preset === 'ecg') {
      this.flyTo(this.bloodMod.ecgCamera.pos, this.bloodMod.ecgCamera.target);
      return;
    }
    if (this.mode !== 'atlas' && this.mode !== 'quiz') {
      const def = this._getActiveModule()?.defaultCamera;
      if (def) this.flyTo(def.pos, def.target);
      return;
    }
    const map = {
      front: { pos: [0.02, 0.3, 1.85], target: [-0.02, 0.16, -0.02] },
      back: { pos: [0.02, 0.3, -1.85], target: [-0.02, 0.16, -0.02] },
      left: { pos: [1.85, 0.3, -0.02], target: [-0.02, 0.16, -0.02] },
      right: { pos: [-1.85, 0.3, -0.02], target: [-0.02, 0.16, -0.02] },
      top: { pos: [0.02, 1.85, 0.22], target: [-0.02, 0.24, -0.04] },
      full: { pos: [0.1, 0.08, 2.45], target: [-0.02, 0.02, -0.02] },
      pelvis: { pos: [0.02, 0.08, 0.72], target: [-0.02, 0.04, -0.04] },
    };
    const p = map[preset] || map.front;
    this.flyTo(p.pos, p.target);
  }

  focusOrgan(organId) {
    this.atlasMod.loadOrgan(organId, true).then(() => {
      const { center, radius } = this.atlasMod.getOrganCenter(organId);
      const dist = Math.max(0.32, radius * 2.3);
      const zSign = organId === 'spinal_cord' || organId.includes('kidney') ? -1 : 1;
      this.flyTo([center.x + dist * 0.25, center.y + dist * 0.14, center.z + zSign * dist], [center.x, center.y, center.z]);
      this.atlasMod.showSubLabelsForOrgan(organId);
    });
  }

  selectOrgan(organId, submeshName = null, shouldFly = false) {
    this.selectedOrganId = organId;
    this.selectedSubmeshName = submeshName;
    this._updateHighlights();
    this.atlasMod.showSubLabelsForOrgan(organId);

    if (organId && shouldFly) {
      this.focusOrgan(organId);
    }
    if (this.callbacks.onSelect) {
      this.callbacks.onSelect(organId, submeshName);
    }
  }

  _updateHighlights() {
    if (this.atlasMod.state.compareA && this.atlasMod.state.compareB) return;
    this.atlasMod.activeOrganGroups.forEach((group, id) => {
      const isSel = id === this.selectedOrganId;
      const isHov = id === this.hoveredOrganId && !isSel;
      group.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (!m.emissive) return;
            if (!m.userData._origEmissive) m.userData._origEmissive = m.emissive.clone();
            if (isSel) {
              m.emissive.setHex(0x0ea5e9);
              m.emissiveIntensity = 0.42;
            } else if (isHov) {
              m.emissive.setHex(0x38bdf8);
              m.emissiveIntensity = 0.2;
            } else {
              m.emissive.copy(m.userData._origEmissive);
              m.emissiveIntensity = 1.0;
            }
          });
        }
      });
    });
  }

  _raycastAtlas(clientX, clientY) {
    if (this.mode !== 'atlas' && this.mode !== 'quiz') return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.atlasMod.bodyContainer.children, true);
    for (const hit of hits) {
      let obj = hit.object;
      let vis = true;
      while (obj) {
        if (!obj.visible) {
          vis = false;
          break;
        }
        obj = obj.parent;
      }
      if (!vis) continue;
      const oid = hit.object.userData.organId;
      if (!oid || oid === 'skin_shell') continue;
      return { organId: oid, submeshName: hit.object.userData.submeshName };
    }
    return null;
  }

  _raycastActiveModuleMesh(clientX, clientY) {
    if (!['skeleton', 'blood', 'skin_hand', 'nervous', 'physio'].includes(this.mode)) return null;
    const active = this._getActiveModule();
    if (!active || !active.root) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(active.root.children, true);
    for (const hit of hits) {
      let obj = hit.object;
      let vis = true;
      while (obj) {
        if (!obj.visible) {
          vis = false;
          break;
        }
        obj = obj.parent;
      }
      if (!vis) continue;
      const lbl = hit.object.userData?.anatomyLabel;
      if (!lbl || /Body Surface|Anatomical Body Contour|Bony Pelvis \(NIH CT Reference\)/i.test(lbl)) continue;
      return { mesh: hit.object, anatomyLabel: lbl };
    }
    return null;
  }

  _clearModuleHover() {
    if (this.hoveredModuleMesh && this.hoveredModuleMesh.material) {
      const m = this.hoveredModuleMesh.material;
      if (m.emissive && m.userData._modOrigEmissive) {
        m.emissive.copy(m.userData._modOrigEmissive);
        m.emissiveIntensity = m.userData._modOrigEmissiveInt ?? 1.0;
      }
    }
    this.hoveredModuleMesh = null;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.camAnim = null;
    });

    dom.addEventListener('pointermove', (e) => {
      if (this.mode !== 'atlas' && this.mode !== 'quiz') {
        const modHit = this._raycastActiveModuleMesh(e.clientX, e.clientY);
        const nextMesh = modHit ? modHit.mesh : null;
        if (nextMesh !== this.hoveredModuleMesh) {
          this._clearModuleHover();
          if (nextMesh && nextMesh.material && nextMesh.material.emissive) {
            const m = nextMesh.material;
            if (!m.userData._modOrigEmissive) {
              m.userData._modOrigEmissive = m.emissive.clone();
              m.userData._modOrigEmissiveInt = m.emissiveIntensity;
            }
            m.emissive.setHex(0x0ea5e9);
            m.emissiveIntensity = 0.32;
            this.hoveredModuleMesh = nextMesh;
          }
          dom.style.cursor = nextMesh ? 'pointer' : 'grab';
        }
        if (this.callbacks.onHover) this.callbacks.onHover(modHit, e.clientX, e.clientY);
        return;
      }
      this._clearModuleHover();
      const hit = this._raycastAtlas(e.clientX, e.clientY);
      const oid = hit ? hit.organId : null;
      if (oid !== this.hoveredOrganId) {
        this.hoveredOrganId = oid;
        this._updateHighlights();
        dom.style.cursor = oid ? 'pointer' : 'grab';
      }
      if (this.callbacks.onHover) this.callbacks.onHover(hit, e.clientX, e.clientY);
    });

    dom.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 6) return;
      if (this.mode === 'atlas' || this.mode === 'quiz') {
        const hit = this._raycastAtlas(e.clientX, e.clientY);
        if (!hit) return;
        if (this.mode === 'quiz') {
          if (this.callbacks.onQuizClick) this.callbacks.onQuizClick(hit.organId);
        } else {
          this.selectOrgan(hit.organId, hit.submeshName, false);
        }
      } else {
        const modHit = this._raycastActiveModuleMesh(e.clientX, e.clientY);
        if (modHit && this.callbacks.onPinInfo) {
          this.callbacks.onPinInfo(
            modHit.anatomyLabel,
            `Real 3D CT/Z-Anatomy mesh selected directly in the scene. Drag to rotate 360°, zoom in to inspect surface landmarks, or click any clinical pin for exam pearls!`
          );
        }
      }
    });

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.labelRenderer.setSize(w, h);
    });
  }

  _startLoop() {
    this.clock = new THREE.Clock();
    let teleAccum = 0;

    const tick = () => {
      requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      if (this.camAnim) {
        this.camAnim.elapsed += dt;
        const t = Math.min(1, this.camAnim.elapsed / this.camAnim.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
        this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
        if (t >= 1) this.camAnim = null;
      }

      this.controls.update();

      const active = this._getActiveModule();
      if (active && active.update) active.update(elapsed, dt);

      teleAccum += dt;
      if (teleAccum > 0.1) {
        teleAccum = 0;
        if (active && active.getTelemetry && this.callbacks.onTelemetry) {
          this.callbacks.onTelemetry(this.mode, active.getTelemetry());
        }
      }

      this.renderer.render(this.scene, this.camera);
      this.labelRenderer.render(this.scene, this.camera);
      this._syncCss2dVisibility();
    };
    tick();
  }

  _syncCss2dVisibility() {
    const visibleItems = [];
    const activeElements = new Set();

    this.scene.traverse((obj) => {
      if (obj.userData && obj.userData.isPinLabel && obj.element) {
        let cur = obj;
        let vis = this.showLabels && this.mode !== 'quiz';
        while (cur && vis) {
          if (!cur.visible) vis = false;
          cur = cur.parent;
        }
        obj.element.style.display = vis ? '' : 'none';
        if (vis) {
          activeElements.add(obj.element);
          visibleItems.push(obj.element);
        }
      }
    });

    // Hide any detached/stale CSS2D elements immediately
    const children = this.labelRenderer.domElement.children;
    for (let i = 0; i < children.length; i++) {
      if (!activeElements.has(children[i])) {
        children[i].style.display = 'none';
      }
    }

    // Automatic 2D Screen-Space Anti-Overlap Spacing (keeps labels clean & never stacked!)
    if (visibleItems.length > 1 && !document.body.classList.contains('labels-dots')) {
      const rects = visibleItems.map((el) => {
        el.style.marginTop = '0px';
        el.style.marginLeft = '0px';
        const r = el.getBoundingClientRect();
        return { el, x: r.left, y: r.top, w: r.width || 90, h: r.height || 20, dy: 0, dx: 0 };
      });
      rects.sort((a, b) => a.y - b.y);

      const padY = 4;
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i];
            const b = rects[j];
            const ax = a.x + a.dx;
            const ay = a.y + a.dy;
            const bx = b.x + b.dx;
            const by = b.y + b.dy;

            const overlapX = ax < bx + b.w + 6 && ax + a.w + 6 > bx;
            const overlapY = ay < by + b.h + padY && ay + a.h + padY > by;
            if (overlapX && overlapY) {
              const pushY = (ay + a.h + padY - by) * 0.55;
              a.dy -= pushY;
              b.dy += pushY;
              // Gently alternate left/right offset so labels fan cleanly off the model centerline!
              const shiftX = (j % 2 === 0 ? 1 : -1) * 14;
              b.dx += shiftX;
            }
          }
        }
      }

      // Safe Viewport Bounds (prevents 3D labels from EVER clipping behind topbar, sidebars, or bottom dock!)
      const leftPanel = document.getElementById('leftPanel');
      const rightPanel = document.getElementById('rightPanel');
      const bottomDock = document.getElementById('bottomDock');
      const isDesktop = window.innerWidth > 1024;
      const minX = isDesktop && leftPanel && !leftPanel.classList.contains('hidden') && !leftPanel.classList.contains('collapsed') ? 322 : 12;
      const maxX = isDesktop && rightPanel && !rightPanel.classList.contains('hidden') && !rightPanel.classList.contains('collapsed') ? window.innerWidth - 372 : window.innerWidth - 12;
      const minY = 66;
      const maxY = bottomDock && !bottomDock.classList.contains('hidden') ? window.innerHeight - 96 : window.innerHeight - 16;

      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        const clampedX = Math.max(minX, Math.min(maxX - r.w, r.x + r.dx));
        const clampedY = Math.max(minY, Math.min(maxY - r.h, r.y + r.dy));
        r.dx = clampedX - r.x;
        r.dy = clampedY - r.y;
      }

      // Final quick vertical de-overlap pass after viewport clamping
      rects.sort((a, b) => (a.y + a.dy) - (b.y + b.dy));
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          const ax = a.x + a.dx, ay = a.y + a.dy;
          const bx = b.x + b.dx, by = b.y + b.dy;
          if (ax < bx + b.w + 4 && ax + a.w + 4 > bx && ay < by + b.h + 3 && ay + a.h + 3 > by) {
            const need = ay + a.h + 3 - by;
            b.dy = Math.min(maxY - b.h - b.y, b.dy + need);
          }
        }
      }

      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (Math.abs(r.dy) > 0.5) r.el.style.marginTop = `${Math.round(r.dy)}px`;
        if (Math.abs(r.dx) > 0.5) r.el.style.marginLeft = `${Math.round(r.dx)}px`;
      }
    } else {
      visibleItems.forEach((el) => {
        el.style.marginTop = '0px';
        el.style.marginLeft = '0px';
      });
    }
  }
}
