import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export function makeClinicalPin(text, { color = '#0369a1', detail = '', key = '', anchor = null, onClick = null } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pin-label';
  btn.innerHTML = `<span class="pin-dot" style="background:${color}"></span><span>${text}</span>`;

  btn.addEventListener('pointerenter', (e) => {
    window.dispatchEvent(
      new CustomEvent('male-atlas-hover', {
        detail: { title: text, body: detail || 'Click to inspect clinical landmarks & NHS/WHO notes.', x: e.clientX, y: e.clientY },
      })
    );
  });
  btn.addEventListener('pointermove', (e) => {
    window.dispatchEvent(
      new CustomEvent('male-atlas-hover', {
        detail: { title: text, body: detail || 'Click to inspect clinical landmarks & NHS/WHO notes.', x: e.clientX, y: e.clientY },
      })
    );
  });
  btn.addEventListener('pointerleave', () => {
    window.dispatchEvent(new CustomEvent('male-atlas-hover', { detail: null }));
  });

  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onClick) onClick(key, text, detail);
  });

  const obj = new CSS2DObject(btn);
  obj.userData.isPinLabel = true;
  obj.userData.pinKey = key;
  obj.userData.pinColor = color;
  if (Array.isArray(anchor) && anchor.length === 3) {
    obj.userData.anchorLocal = new THREE.Vector3(anchor[0], anchor[1], anchor[2]);
  }
  return obj;
}

export function setGroupLabelsVisible(group, visible) {
  if (!group) return;
  group.traverse((child) => {
    if (child.userData && child.userData.isPinLabel) {
      child.visible = Boolean(visible) && child.userData.forceHidden !== true;
    }
  });
}
