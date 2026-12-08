import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { setGroupLabelsVisible } from './labels.js?v=2';
import { buildFullPelvisLab } from './builders/buildFullPelvisLab.js?v=8';
import { buildComparisonLab } from './builders/buildComparisonLab.js?v=11';
import { buildScrotalLayersLab } from './builders/buildScrotalLayersLab.js?v=10';
import { buildPhimosisLab } from './builders/buildPhimosisLab.js?v=10';
import { buildWhoMethodsLab } from './builders/buildWhoMethodsLab.js?v=11';

export class MaleAnatomyEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.mode = 'pelvis';
    this.showLabels = true;
    this.camAnim = null;
    this.clock = new THREE.Clock();

    this._initScene();
    this._initModules();
    this._bindPointer();
    this._animate();
  }

  _initScene() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.02, 50);
    this.camera.position.set(0.28, 0.08, 3.95);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.56;
      pmrem.dispose();
    } catch (_) {}

    // Crisp Textbook SVG Leader-Line Overlay connecting every 3D callout pill to its exact anatomical point!
    this.leaderSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.leaderSvg.setAttribute('class', 'leader-svg');
    this.leaderSvg.style.position = 'absolute';
    this.leaderSvg.style.inset = '0';
    this.leaderSvg.style.width = '100%';
    this.leaderSvg.style.height = '100%';
    this.leaderSvg.style.pointerEvents = 'none';
    this.leaderSvg.style.zIndex = '5';
    this.container.appendChild(this.leaderSvg);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.inset = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.labelRenderer.domElement.style.zIndex = '6';
    this.container.appendChild(this.labelRenderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 0.4;
    this.controls.maxDistance = 10.0;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 1.8;

    // 3-Point Medical Studio Lighting
    this.hemi = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 0.94);
    this.key = new THREE.DirectionalLight(0xfffdf9, 1.32);
    this.key.position.set(2.8, 4.2, 3.5);
    this.rim = new THREE.DirectionalLight(0x7dd3fc, 0.62);
    this.rim.position.set(-3.2, 2.2, -3.0);
    this.fill = new THREE.DirectionalLight(0xfef2f2, 0.42);
    this.fill.position.set(-2.2, -1.6, 2.2);
    this.scene.add(this.hemi, this.key, this.rim, this.fill);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.downPos = { x: 0, y: 0 };
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();

    window.addEventListener('resize', () => {
      const nw = this.container.clientWidth || window.innerWidth;
      const nh = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
      this.labelRenderer.setSize(nw, nh);
    });
  }

  _initModules() {
    const onSelect = (structKey) => this.callbacks.onSelectStructure?.(structKey);
    const onLoadStatus = (msg, busy) => this.callbacks.onLoadStatus?.(msg, busy);

    this.modules = {
      pelvis: buildFullPelvisLab({ onSelect, onLoadStatus }),
      compare: buildComparisonLab({ onSelect }),
      layers: buildScrotalLayersLab({ onSelect }),
      phimosis: buildPhimosisLab({ onSelect }),
      methods: buildWhoMethodsLab({ onSelect }),
    };

    Object.values(this.modules).forEach((m) => {
      m.root.visible = false;
      this.scene.add(m.root);
    });

    this.setMode('pelvis');
  }

  _bindPointer() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.downPos = { x: e.clientX, y: e.clientY };
      this.camAnim = null;
    });

    dom.addEventListener('pointerleave', () => {
      window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
    });

    dom.addEventListener('pointermove', (e) => {
      // Never pop up 3D hover tooltip while taking the OSCE Quiz!
      if (this.mode === 'quiz') {
        window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
        return;
      }
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const mod = this.getActiveModule();
      if (!mod) return;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(mod.root.children, true).filter((h) => h.object.visible && h.object.userData?.anatomyLabel);
      // Prioritize opaque anatomical structures over translucent ghost pelvis/skin shells!
      const isOpaque = (obj) => {
        const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        return !m || !m.transparent || (m.opacity !== undefined && m.opacity >= 0.45);
      };
      const labeled = hits.find((h) => isOpaque(h.object)) || hits[0];
      if (labeled) {
        dom.style.cursor = 'pointer';
        window.dispatchEvent(
          new CustomEvent('male-atlas-hover', {
            detail: {
              title: labeled.object.userData.anatomyLabel,
              body: 'Click to inspect clinical anatomy & NHS/WHO pearls.',
              x: e.clientX,
              y: e.clientY,
            },
          })
        );
      } else {
        dom.style.cursor = 'grab';
        window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
      }
    });

    dom.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 6) return;
      const mod = this.getActiveModule();
      if (!mod) return;
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(mod.root.children, true).filter((h) => h.object.visible && h.object.userData?.structKey);
      const isOpaque = (obj) => {
        const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        return !m || !m.transparent || (m.opacity !== undefined && m.opacity >= 0.45);
      };
      const hit = hits.find((h) => isOpaque(h.object)) || hits[0];
      if (hit) {
        this.callbacks.onSelectStructure?.(hit.object.userData.structKey);
      }
    });
  }

  getActiveModule() {
    const key = this.mode === 'quiz' ? 'pelvis' : this.mode;
    return this.modules[key];
  }

  setMode(mode) {
    this.mode = mode;
    window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
    const activeKey = mode === 'quiz' ? 'pelvis' : mode;
    Object.entries(this.modules).forEach(([k, m]) => {
      const vis = k === activeKey;
      m.root.visible = vis;
      setGroupLabelsVisible(m.root, vis && this.showLabels);
    });

    const active = this.modules[activeKey];
    active.onActivate?.();
    if (active?.defaultCamera) {
      this.flyTo(active.defaultCamera.pos, active.defaultCamera.target, 0.5);
    }
  }

  setShowLabels(val) {
    this.showLabels = Boolean(val);
    const activeKey = this.mode === 'quiz' ? 'pelvis' : this.mode;
    Object.entries(this.modules).forEach(([k, m]) => {
      setGroupLabelsVisible(m.root, k === activeKey && this.showLabels);
    });
  }

  setAutoRotate(val) {
    this.controls.autoRotate = Boolean(val);
  }

  setTheme(isDark) {
    this.hemi.intensity = isDark ? 0.96 : 1.18;
    this.key.intensity = isDark ? 1.44 : 1.32;
  }

  setTurntableDeg(deg) {
    this.camAnim = null;
    const t = this.controls.target;
    const off = new THREE.Vector3().subVectors(this.camera.position, t);
    const r = Math.max(0.5, Math.hypot(off.x, off.z));
    const rad = THREE.MathUtils.degToRad(deg);
    this.camera.position.set(t.x + Math.sin(rad) * r, this.camera.position.y, t.z + Math.cos(rad) * r);
    this.controls.update();
  }

  flyTo(posArr, targetArr, duration = 0.5) {
    this.camAnim = {
      t: 0,
      dur: duration,
      p0: this.camera.position.clone(),
      p1: new THREE.Vector3(...posArr),
      t0: this.controls.target.clone(),
      t1: new THREE.Vector3(...targetArr),
    };
  }

  _renderLeaderLines() {
    const mod = this.getActiveModule();
    if (!this.showLabels || !mod) {
      if (this.leaderSvg.childNodes.length) this.leaderSvg.innerHTML = '';
      return;
    }

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    let markup = '';

    mod.root.traverse((child) => {
      if (!child.visible || !child.userData?.isPinLabel || !child.userData?.anchorLocal) return;
      child.getWorldPosition(this._tmpA);
      this._tmpB.copy(child.userData.anchorLocal);
      if (child.parent) child.parent.localToWorld(this._tmpB);

      this._tmpA.project(this.camera);
      this._tmpB.project(this.camera);
      if (this._tmpA.z > 1 || this._tmpB.z > 1) return;

      const x1 = (this._tmpA.x * 0.5 + 0.5) * w;
      const y1 = (-this._tmpA.y * 0.5 + 0.5) * h;
      const x2 = (this._tmpB.x * 0.5 + 0.5) * w;
      const y2 = (-this._tmpB.y * 0.5 + 0.5) * h;
      const col = child.userData.pinColor || '#0369a1';

      markup += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="1.4" stroke-opacity="0.72" stroke-dasharray="3 2"/>`;
      markup += `<circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.4" fill="${col}" stroke="#ffffff" stroke-width="1.3"/>`;
    });

    this.leaderSvg.innerHTML = markup;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.camAnim) {
      this.camAnim.t += dt;
      const k = Math.min(1, this.camAnim.t / this.camAnim.dur);
      const ease = 1 - Math.pow(1 - k, 3);
      this.camera.position.lerpVectors(this.camAnim.p0, this.camAnim.p1, ease);
      this.controls.target.lerpVectors(this.camAnim.t0, this.camAnim.t1, ease);
      if (k >= 1) this.camAnim = null;
    }

    const active = this.getActiveModule();
    active?.update?.(dt, elapsed, (newStage) => this.callbacks.onWhoAutoStage?.(newStage));

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
    this._renderLeaderLines();
  }
}
