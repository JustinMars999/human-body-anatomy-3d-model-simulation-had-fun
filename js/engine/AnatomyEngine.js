import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildRealBodyAtlas } from './builders/buildRealBodyAtlas.js';
import { buildBloodFlowLab } from './builders/buildBloodFlowLab.js';
import { buildMuscleBoneLab } from './builders/buildMuscleBoneLab.js';
import { buildChemicalLab } from './builders/buildChemicalLab.js';
import { buildSurgicalCircumcisionLab } from './builders/buildSurgicalCircumcisionLab.js';
import { buildSkinHandLab } from './builders/buildSkinHandLab.js';

export class AnatomyEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.mode = 'atlas'; // 'atlas' | 'surgical' | 'skin_hand' | 'blood' | 'physio' | 'quiz'
    this.physioSub = 'muscle'; // 'muscle' | 'chemical'
    this.selectedOrganId = null;
    this.selectedSubmeshName = null;
    this.hoveredOrganId = null;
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

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.02, 40);
    this.camera.position.set(0.12, 0.34, 1.55);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true; // Enables real 3D surgical slicing planes!
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 0.22;
    this.controls.maxDistance = 6.5;
    this.controls.target.set(-0.02, 0.28, -0.02);

    // Clinical Studio 3-Point Lighting (crisp, natural medical scan rendering)
    this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    this.keyLight.position.set(2.8, 3.8, 3.6);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    this.rimLight.position.set(-3.0, 2.2, -3.2);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0xfee2e2, 0.5);
    this.fillLight.position.set(-2.2, -1.6, 2.0);
    this.scene.add(this.fillLight);

    // Illuminated Circular Medical Studio Stage (inspired by VisionVix clinical UI!)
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
  }

  _initModules() {
    this.atlasMod = buildRealBodyAtlas({
      onLoadProgress: (info) => {
        if (this.callbacks.onLoadProgress) this.callbacks.onLoadProgress(info);
      },
    });
    this.surgicalMod = buildSurgicalCircumcisionLab();
    this.skinHandMod = buildSkinHandLab();
    this.bloodMod = buildBloodFlowLab();
    this.muscleMod = buildMuscleBoneLab();
    this.chemMod = buildChemicalLab();

    [
      this.atlasMod,
      this.surgicalMod,
      this.skinHandMod,
      this.bloodMod,
      this.muscleMod,
      this.chemMod,
    ].forEach((m) => {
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

  setMode(newMode) {
    this.mode = newMode;
    const isAtlasLike = newMode === 'atlas' || newMode === 'quiz';

    this.atlasMod.root.visible = isAtlasLike;
    this.stageGroup.visible = isAtlasLike;
    this.surgicalMod.root.visible = newMode === 'surgical';
    this.skinHandMod.root.visible = newMode === 'skin_hand';
    this.bloodMod.root.visible = newMode === 'blood';
    this.muscleMod.root.visible = newMode === 'physio' && this.physioSub === 'muscle';
    this.chemMod.root.visible = newMode === 'physio' && this.physioSub === 'chemical';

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
      const active = this._getActiveModule();
      if (active?.defaultCamera) this.flyTo(active.defaultCamera.pos, active.defaultCamera.target);
    }
  }

  _getActiveModule() {
    if (this.mode === 'atlas' || this.mode === 'quiz') return this.atlasMod;
    if (this.mode === 'surgical') return this.surgicalMod;
    if (this.mode === 'skin_hand') return this.skinHandMod;
    if (this.mode === 'blood') return this.bloodMod;
    if (this.mode === 'physio') return this.physioSub === 'muscle' ? this.muscleMod : this.chemMod;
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
    if (this.mode !== 'atlas' && this.mode !== 'quiz') {
      const def = this._getActiveModule()?.defaultCamera;
      if (def) this.flyTo(def.pos, def.target);
      return;
    }
    const map = {
      front: { pos: [0.02, 0.34, 1.55], target: [-0.02, 0.28, -0.02] },
      back: { pos: [0.02, 0.34, -1.55], target: [-0.02, 0.28, -0.02] },
      left: { pos: [1.55, 0.34, -0.02], target: [-0.02, 0.28, -0.02] },
      right: { pos: [-1.55, 0.34, -0.02], target: [-0.02, 0.28, -0.02] },
      full: { pos: [0.1, 0.08, 2.35], target: [-0.02, 0.02, -0.02] },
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
    });
  }

  selectOrgan(organId, submeshName = null, shouldFly = false) {
    this.selectedOrganId = organId;
    this.selectedSubmeshName = submeshName;
    this._updateHighlights();

    if (organId && shouldFly) {
      this.focusOrgan(organId);
    }
    if (this.callbacks.onSelect) {
      this.callbacks.onSelect(organId, submeshName);
    }
  }

  _updateHighlights() {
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
      if (!oid) continue;
      if (oid === 'skin_shell') continue; // Always click through translucent body shell to organs!
      return { organId: oid, submeshName: hit.object.userData.submeshName };
    }
    return null;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.camAnim = null;
    });

    dom.addEventListener('pointermove', (e) => {
      if (this.mode !== 'atlas' && this.mode !== 'quiz') {
        dom.style.cursor = 'grab';
        return;
      }
      const hit = this._raycastAtlas(e.clientX, e.clientY);
      const oid = hit ? hit.organId : null;
      if (oid !== this.hoveredOrganId) {
        this.hoveredOrganId = oid;
        this._updateHighlights();
        dom.style.cursor = oid ? 'pointer' : 'grab';
      }
      if (this.callbacks.onHover) {
        this.callbacks.onHover(hit, e.clientX, e.clientY);
      }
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
      }
    });

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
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
    };
    tick();
  }
}
