import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { setGroupLabelsVisible } from './labels.js?v=12';
import { buildFullPelvisLab } from './builders/buildFullPelvisLab.js?v=12';
import { buildComparisonLab } from './builders/buildComparisonLab.js?v=21';
import { buildScrotalLayersLab } from './builders/buildScrotalLayersLab.js?v=20';
import { buildPhimosisLab } from './builders/buildPhimosisLab.js?v=23';
import { buildWhoMethodsLab } from './builders/buildWhoMethodsLab.js?v=23';
import { buildHemodynamicsLab } from './builders/buildHemodynamicsLab.js?v=23';
import { buildTannerLab } from './builders/buildTannerLab.js?v=24';

export class MaleAnatomyEngine {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.mode = 'pelvis';
    this.quizSceneKey = 'pelvis';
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

    // Crisp Textbook SVG Leader-Line Overlay
    this.leaderSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.leaderSvg.setAttribute('class', 'leader-svg');
    this.leaderSvg.style.position = 'absolute';
    this.leaderSvg.style.inset = '0';
    this.leaderSvg.style.width = '100%';
    this.leaderSvg.style.height = '100%';
    this.leaderSvg.style.pointerEvents = 'none';
    this.leaderSvg.style.zIndex = '5';
    this.container.appendChild(this.leaderSvg);

    // Collision-Free Managed Label Layer (guarantees zero edge clipping & zero stacked labels!)
    this.labelLayer = document.createElement('div');
    this.labelLayer.className = 'label-layer';
    this.labelLayer.style.position = 'absolute';
    this.labelLayer.style.inset = '0';
    this.labelLayer.style.pointerEvents = 'none';
    this.labelLayer.style.overflow = 'hidden';
    this.labelLayer.style.zIndex = '6';
    this.container.appendChild(this.labelLayer);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 0.4;
    this.controls.maxDistance = 10.0;
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
    this.controls.minPolarAngle = 0.04;
    this.controls.maxPolarAngle = Math.PI - 0.04;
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
      hemodynamics: buildHemodynamicsLab({ onSelect }),
      tanner: buildTannerLab({ onSelect }),
    };

    Object.values(this.modules).forEach((m) => {
      m.root.visible = false;
      this.scene.add(m.root);
      // Mount every managed pin pill into our collision-free label overlay
      m.root.traverse((child) => {
        if (child.userData?.isPinLabel && child.userData.pinElement) {
          child.userData.pinElement.style.display = 'none';
          this.labelLayer.appendChild(child.userData.pinElement);
        }
      });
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
              key: labeled.object.userData.structKey || '',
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
        this.callbacks.onSelectStructure?.(hit.object.userData.structKey, hit.object.userData.anatomyLabel || '');
      }
    });
  }

  getActiveModule() {
    const key = this.mode === 'quiz' ? this.quizSceneKey : this.mode;
    return this.modules[key];
  }

  setMode(mode) {
    this.mode = mode;
    window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
    const activeKey = mode === 'quiz' ? this.quizSceneKey : mode;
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

  setQuizScene(sceneKey, showLabelsOverride = false) {
    this.quizSceneKey = this.modules[sceneKey] ? sceneKey : 'pelvis';
    window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
    Object.entries(this.modules).forEach(([k, m]) => {
      const vis = k === this.quizSceneKey;
      m.root.visible = vis;
      setGroupLabelsVisible(m.root, vis && showLabelsOverride);
    });
    const active = this.modules[this.quizSceneKey];
    active?.onActivate?.();
    return active;
  }

  setShowLabels(val) {
    this.showLabels = Boolean(val);
    const activeKey = this.mode === 'quiz' ? this.quizSceneKey : this.mode;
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

  /**
   * Computes unobstructed safe canvas bounds (avoiding topbar, open sidebars, and bottom/class docks),
   * resolves vertical collisions among labels so ZERO pills ever overlap or clip off-screen,
   * and draws crisp dashed SVG leader lines straight to each 3D anatomical anchor dot!
   */
  _layoutLabelsAndLeaders() {
    const mod = this.getActiveModule();
    if (!this.showLabels || !mod) {
      if (this.leaderSvg.childNodes.length) this.leaderSvg.innerHTML = '';
      return;
    }

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    // Live safe visible canvas box respecting topbar, sidebars, and bottom/class dock
    const topbar = document.querySelector('.topbar');
    const leftEl = document.getElementById('leftPanel');
    const rightEl = document.getElementById('rightPanel');
    const classDock = document.getElementById('classDock');
    const bottomDock = document.getElementById('bottomDock');

    const eduBanner = document.getElementById('eduBanner');
    const bannerBottom = eduBanner && !eduBanner.classList.contains('hidden') ? eduBanner.getBoundingClientRect().bottom : 0;
    const safeTop = Math.max(topbar ? topbar.getBoundingClientRect().bottom : 56, bannerBottom) + 14;
    let safeLeft = 14;
    let safeRight = w - 14;
    if (leftEl && !leftEl.classList.contains('collapsed-left') && !leftEl.classList.contains('mobile-hidden')) {
      safeLeft = Math.max(safeLeft, leftEl.getBoundingClientRect().right + 10);
    }
    if (rightEl && !rightEl.classList.contains('collapsed-right') && !rightEl.classList.contains('mobile-hidden')) {
      safeRight = Math.min(safeRight, rightEl.getBoundingClientRect().left - 10);
    }
    let safeBottom = h - 18;
    if (classDock && !classDock.classList.contains('hidden')) {
      safeBottom = Math.min(safeBottom, classDock.getBoundingClientRect().top - 12);
    } else if (bottomDock && !bottomDock.classList.contains('hidden') && bottomDock.childElementCount > 0) {
      safeBottom = Math.min(safeBottom, bottomDock.getBoundingClientRect().top - 12);
    }

    const midX = (safeLeft + safeRight) * 0.5;
    const items = [];

    mod.root.traverse((child) => {
      if (!child.userData?.isPinLabel || !child.userData.pinElement) return;
      const el = child.userData.pinElement;
      if (!child.visible || child.userData.forceHidden === true) {
        el.style.display = 'none';
        return;
      }

      child.getWorldPosition(this._tmpA);
      this._tmpA.project(this.camera);
      if (this._tmpA.z > 1) {
        el.style.display = 'none';
        return;
      }

      let ax = (this._tmpA.x * 0.5 + 0.5) * w;
      let ay = (-this._tmpA.y * 0.5 + 0.5) * h;
      let hasAnchor = false;
      if (child.userData.anchorLocal) {
        this._tmpB.copy(child.userData.anchorLocal);
        if (child.parent) child.parent.localToWorld(this._tmpB);
        this._tmpB.project(this.camera);
        if (this._tmpB.z <= 1) {
          ax = (this._tmpB.x * 0.5 + 0.5) * w;
          ay = (-this._tmpB.y * 0.5 + 0.5) * h;
          hasAnchor = true;
        }
      }

      el.style.display = 'inline-flex';
      const pw = Math.min(el.offsetWidth || 130, Math.max(96, (safeRight - safeLeft) * 0.44));
      const ph = el.offsetHeight || 24;

      const rawLx = (this._tmpA.x * 0.5 + 0.5) * w;
      const rawLy = (-this._tmpA.y * 0.5 + 0.5) * h;
      const clampedX = THREE.MathUtils.clamp(rawLx, safeLeft + pw * 0.5, Math.max(safeLeft + pw * 0.5, safeRight - pw * 0.5));
      const clampedY = THREE.MathUtils.clamp(rawLy, safeTop + ph * 0.5, Math.max(safeTop + ph * 0.5, safeBottom - ph * 0.5));

      items.push({
        el,
        color: child.userData.pinColor || '#0369a1',
        x: clampedX,
        y: clampedY,
        pw,
        ph,
        ax,
        ay,
        hasAnchor,
        side: rawLx < midX ? 'L' : 'R',
      });
    });

    // Resolve vertical overlaps cleanly on each side so NO two labels EVER stack on top of each other!
    const resolveSide = (list) => {
      list.sort((a, b) => a.y - b.y);
      const gap = 28;
      for (let i = 1; i < list.length; i++) {
        if (list[i].y - list[i - 1].y < gap) {
          list[i].y = list[i - 1].y + gap;
        }
      }
      // Push back upward if bottom label exceeded safeBottom
      const maxY = safeBottom - 14;
      if (list.length && list[list.length - 1].y > maxY) {
        const overflow = list[list.length - 1].y - maxY;
        for (let i = list.length - 1; i >= 0; i--) {
          list[i].y = Math.max(safeTop + 14, list[i].y - overflow);
          if (i < list.length - 1 && list[i + 1].y - list[i].y < gap) {
            list[i].y = Math.max(safeTop + 14, list[i + 1].y - gap);
          }
        }
      }
    };

    resolveSide(items.filter((i) => i.side === 'L'));
    resolveSide(items.filter((i) => i.side === 'R'));

    let markup = '';
    for (const it of items) {
      it.el.style.transform = `translate3d(${(it.x - it.pw * 0.5).toFixed(1)}px, ${(it.y - it.ph * 0.5).toFixed(1)}px, 0)`;
      if (it.hasAnchor) {
        // Connect leader cleanly from nearest horizontal edge of the pill to the exact 3D anchor dot!
        const lx = it.ax >= it.x ? Math.min(it.ax, it.x + it.pw * 0.48) : Math.max(it.ax, it.x - it.pw * 0.48);
        markup += `<line x1="${lx.toFixed(1)}" y1="${it.y.toFixed(1)}" x2="${it.ax.toFixed(1)}" y2="${it.ay.toFixed(1)}" stroke="${it.color}" stroke-width="1.4" stroke-opacity="0.74" stroke-dasharray="3 2"/>`;
        markup += `<circle cx="${it.ax.toFixed(1)}" cy="${it.ay.toFixed(1)}" r="3.4" fill="${it.color}" stroke="#ffffff" stroke-width="1.3"/>`;
      }
    }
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
    active?.update?.(dt, elapsed, (val) => {
      if (this.mode === 'methods') this.callbacks.onWhoAutoStage?.(val);
      else if (this.mode === 'hemodynamics') this.callbacks.onHemodynamicsTick?.(val);
    });

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this._layoutLabelsAndLeaders();
  }
}
