import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildBodyExplorer } from './builders/buildBodyExplorer.js';
import { buildBloodFlowLab } from './builders/buildBloodFlowLab.js';
import { buildMuscleBoneLab } from './builders/buildMuscleBoneLab.js';
import { buildChemicalLab } from './builders/buildChemicalLab.js';
import { buildClinicalLab } from './builders/buildClinicalLab.js';
import { ANATOMY_STRUCTURES, LAYER_CONFIG } from '../data/anatomyData.js';

export class AnatomyEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.mode = 'body'; // 'body' | 'blood' | 'muscle' | 'chemical' | 'clinical' | 'quiz'
    this.selectedId = null;
    this.hoveredId = null;
    this.hiddenStructures = new Set();
    this.isolatedId = null;
    this.explodeAmount = 0;

    this.layerState = {};
    LAYER_CONFIG.forEach((l) => {
      this.layerState[l.id] = { visible: l.defaultVisible, opacity: l.defaultOpacity };
    });

    // Camera transition state
    this.camAnim = null;

    this._initScene();
    this._initModules();
    this._bindEvents();
    this._applyLayerStates();
    this._startLoop();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 60);
    this.camera.position.set(0.3, 0.65, 3.65);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    // OrbitControls — smooth damping for mouse & touch (iPad/phone friendly!)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 0.9;
    this.controls.maxDistance = 8.0;
    this.controls.target.set(0, 0.35, 0);

    // Studio 3-Point Medical Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(3.2, 4.5, 4.2);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-3.5, 2.5, -3.5);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfda4af, 0.42);
    fillLight.position.set(-2.5, -2.0, 2.2);
    this.scene.add(fillLight);

    // Subtle medical holographic floor grid
    const grid = new THREE.GridHelper(5.5, 22, 0x1e3a5f, 0x0f1f38);
    grid.position.y = -1.36;
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    this.floorGrid = grid;
    this.scene.add(grid);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
  }

  _initModules() {
    this.bodyMod = buildBodyExplorer();
    this.bloodMod = buildBloodFlowLab();
    this.muscleMod = buildMuscleBoneLab();
    this.chemMod = buildChemicalLab();
    this.clinMod = buildClinicalLab();

    this.modules = {
      body: this.bodyMod,
      quiz: this.bodyMod,
      blood: this.bloodMod,
      muscle: this.muscleMod,
      chemical: this.chemMod,
      clinical: this.clinMod,
    };

    [this.bodyMod, this.bloodMod, this.muscleMod, this.chemMod, this.clinMod].forEach((m) => {
      m.root.visible = false;
      this.scene.add(m.root);
    });

    this.bodyMod.root.visible = true;
  }

  setMode(newMode) {
    this.mode = newMode;
    const isBodyLike = newMode === 'body' || newMode === 'quiz';

    this.bodyMod.root.visible = isBodyLike;
    this.bloodMod.root.visible = newMode === 'blood';
    this.muscleMod.root.visible = newMode === 'muscle';
    this.chemMod.root.visible = newMode === 'chemical';
    this.clinMod.root.visible = newMode === 'clinical';
    this.floorGrid.visible = isBodyLike;

    const active = this.modules[newMode];
    if (active && active.defaultCamera) {
      this.flyTo(active.defaultCamera.pos, active.defaultCamera.target);
    }

    if (newMode !== 'body') {
      this.selectStructure(null);
    }
  }

  flyTo(posArr, targetArr, duration = 0.65) {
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
    if (this.mode !== 'body' && this.mode !== 'quiz') {
      const def = this.modules[this.mode]?.defaultCamera;
      if (def) this.flyTo(def.pos, def.target);
      return;
    }
    const map = {
      front: { pos: [0, 0.52, 3.65], target: [0, 0.35, 0] },
      back: { pos: [0, 0.52, -3.65], target: [0, 0.35, 0] },
      left: { pos: [3.65, 0.52, 0], target: [0, 0.35, 0] },
      right: { pos: [-3.65, 0.52, 0], target: [0, 0.35, 0] },
      upper: { pos: [0.15, 1.05, 1.85], target: [0, 0.92, 0] },
    };
    const p = map[preset] || map.front;
    this.flyTo(p.pos, p.target);
  }

  setLayerVisible(layerId, visible) {
    if (!this.layerState[layerId]) return;
    this.layerState[layerId].visible = visible;
    this._applyLayerStates();
  }

  setLayerOpacity(layerId, opacity) {
    if (!this.layerState[layerId]) return;
    this.layerState[layerId].opacity = opacity;
    this._applyLayerStates();
  }

  applySystemPreset(presetName) {
    this.hiddenStructures.clear();
    this.isolatedId = null;

    const presets = {
      all: { skin: [true, 0.22], muscular: [true, 0.72], circulatory: [true, 1], respiratory: [true, 0.92], digestive: [true, 0.95], urinary: [true, 0.98], nervous: [true, 1], skeletal: [true, 1] },
      skeleton: { skin: [false, 0.2], muscular: [false, 0.7], circulatory: [false, 1], respiratory: [false, 0.9], digestive: [false, 0.95], urinary: [false, 0.95], nervous: [false, 1], skeletal: [true, 1] },
      muscles: { skin: [false, 0.2], muscular: [true, 0.96], circulatory: [false, 1], respiratory: [false, 0.9], digestive: [false, 0.95], urinary: [false, 0.95], nervous: [false, 1], skeletal: [true, 1] },
      organs: { skin: [true, 0.14], muscular: [false, 0.7], circulatory: [true, 1], respiratory: [true, 0.92], digestive: [true, 0.96], urinary: [true, 1], nervous: [true, 1], skeletal: [true, 0.35] },
      nervous_circ: { skin: [true, 0.12], muscular: [false, 0.7], circulatory: [true, 1], respiratory: [false, 0.9], digestive: [false, 0.95], urinary: [false, 0.95], nervous: [true, 1], skeletal: [true, 0.28] },
    };

    const chosen = presets[presetName] || presets.all;
    Object.entries(chosen).forEach(([id, [vis, op]]) => {
      if (this.layerState[id]) {
        this.layerState[id].visible = vis;
        this.layerState[id].opacity = op;
      }
    });
    this._applyLayerStates();
    return this.layerState;
  }

  focusQuizLayers(layerIds) {
    this.hiddenStructures.clear();
    this.isolatedId = null;
    const set = new Set(layerIds);
    LAYER_CONFIG.forEach((l) => {
      this.layerState[l.id].visible = set.has(l.id);
      this.layerState[l.id].opacity = l.id === 'skeletal' && !set.has('skeletal') ? 0.3 : l.id === 'skeletal' && layerIds.length > 1 ? 0.35 : 0.95;
    });
    this._applyLayerStates();
  }

  setExplode(amount) {
    this.explodeAmount = amount;
    Object.values(this.bodyMod.structures).forEach((group) => {
      const base = group.userData.basePosition;
      const off = group.userData.explodeOffset;
      if (base && off) {
        group.position.copy(base).addScaledVector(off, amount);
      }
    });
  }

  hideStructure(id) {
    if (!id) return;
    this.hiddenStructures.add(id);
    if (this.isolatedId === id) this.isolatedId = null;
    if (this.selectedId === id) this.selectStructure(null);
    this._applyLayerStates();
  }

  isolateStructure(id) {
    this.isolatedId = this.isolatedId === id ? null : id;
    this._applyLayerStates();
  }

  showAllStructures() {
    this.hiddenStructures.clear();
    this.isolatedId = null;
    this._applyLayerStates();
  }

  selectStructure(id, shouldFly = false) {
    this.selectedId = id;
    this._updateHighlights();

    if (id && shouldFly && ANATOMY_STRUCTURES[id]) {
      const info = ANATOMY_STRUCTURES[id];
      // Make sure its layer is visible
      if (this.layerState[info.layer] && !this.layerState[info.layer].visible) {
        this.layerState[info.layer].visible = true;
      }
      this.hiddenStructures.delete(id);
      this._applyLayerStates();
      if (info.cameraOffset && info.focusTarget) {
        this.flyTo(info.cameraOffset, info.focusTarget);
      }
    }

    if (this.callbacks.onSelect) {
      this.callbacks.onSelect(id);
    }
  }

  updateLabParams(mode, params) {
    const mod = this.modules[mode];
    if (mod && mod.setParams) {
      mod.setParams(params);
    }
  }

  _applyLayerStates() {
    Object.entries(this.bodyMod.structures).forEach(([id, group]) => {
      const layerId = group.userData.layerId;
      const st = this.layerState[layerId] || { visible: true, opacity: 1 };

      let vis = st.visible && !this.hiddenStructures.has(id);
      if (this.isolatedId) {
        vis = id === this.isolatedId;
      }
      group.visible = vis;

      const op = this.isolatedId === id ? 1.0 : st.opacity;
      group.traverse((child) => {
        if (child.isMesh && child.material) {
          child.material.transparent = op < 0.99 || layerId === 'skin';
          child.material.opacity = op;
          child.material.depthWrite = op >= 0.85 && layerId !== 'skin';
        }
      });
    });
  }

  _updateHighlights() {
    Object.entries(this.bodyMod.structures).forEach(([id, group]) => {
      const isSelected = id === this.selectedId;
      const isHovered = id === this.hoveredId && !isSelected;

      group.traverse((child) => {
        if (child.isMesh && child.material && child.material.emissive) {
          if (child.userData.origEmissive === undefined) {
            child.userData.origEmissive = child.material.emissive.clone();
          }
          if (isSelected) {
            child.material.emissive.setHex(0x0ea5e9);
            child.material.emissiveIntensity = 0.65;
          } else if (isHovered) {
            child.material.emissive.setHex(0x38bdf8);
            child.material.emissiveIntensity = 0.3;
          } else {
            child.material.emissive.copy(child.userData.origEmissive);
            child.material.emissiveIntensity = 1.0;
          }
        }
      });
    });
  }

  _raycastBody(clientX, clientY) {
    if (this.mode !== 'body' && this.mode !== 'quiz') return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.bodyMod.root.children, true);

    // Prefer non-skin internal/muscle/bone hits when skin is semi-transparent!
    let skinHit = null;
    for (const hit of hits) {
      let obj = hit.object;
      let visibleChain = true;
      while (obj) {
        if (!obj.visible) {
          visibleChain = false;
          break;
        }
        obj = obj.parent;
      }
      if (!visibleChain) continue;

      const sid = hit.object.userData.structureId;
      if (!sid) continue;
      if (sid === 'skin_shell') {
        if (!skinHit && this.layerState.skin.opacity > 0.55) skinHit = sid;
        continue;
      }
      return sid;
    }
    return skinHit;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.camAnim = null; // user takes manual control
    };

    this._onPointerMove = (e) => {
      if (this.mode !== 'body' && this.mode !== 'quiz') {
        dom.style.cursor = 'grab';
        return;
      }
      const sid = this._raycastBody(e.clientX, e.clientY);
      if (sid !== this.hoveredId) {
        this.hoveredId = sid;
        this._updateHighlights();
        dom.style.cursor = sid ? 'pointer' : 'grab';
        if (this.callbacks.onHover) {
          this.callbacks.onHover(sid, e.clientX, e.clientY);
        }
      } else if (sid && this.callbacks.onHover) {
        this.callbacks.onHover(sid, e.clientX, e.clientY);
      }
    };

    this._onPointerUp = (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // was a drag/orbit, not a click!

      if (this.mode === 'body' || this.mode === 'quiz') {
        const sid = this._raycastBody(e.clientX, e.clientY);
        if (this.mode === 'quiz') {
          if (sid && this.callbacks.onQuizClick) {
            this.callbacks.onQuizClick(sid);
          }
        } else if (sid) {
          this.selectStructure(sid, false);
        }
      }
    };

    this._onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('resize', this._onResize);
  }

  _startLoop() {
    this.clock = new THREE.Clock();
    let telemetryTimer = 0;

    const tick = () => {
      this._rafId = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      // Smooth camera transition
      if (this.camAnim) {
        this.camAnim.elapsed += dt;
        const t = Math.min(1, this.camAnim.elapsed / this.camAnim.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
        this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
        if (t >= 1) this.camAnim = null;
      }

      this.controls.update();

      const active = this.modules[this.mode];
      if (active && active.update) {
        active.update(elapsed, dt);
      }

      // Send live telemetry at ~10Hz to keep UI snappy & lightweight
      telemetryTimer += dt;
      if (telemetryTimer > 0.1) {
        telemetryTimer = 0;
        if (active && active.getTelemetry && this.callbacks.onTelemetry) {
          this.callbacks.onTelemetry(this.mode, active.getTelemetry());
        }
      }

      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }
}
