import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

/**
 * Creates a clean, clickable medical callout pin attached directly to a 3D point.
 * Clicking a pin calls onClick(id) to inspect that structure's exact function.
 */
export function makePinLabel(text, { color = '#0284c7', sub = false, onClick = null, title = '' } = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = sub ? 'pin-label pin-sub' : 'pin-label';
  if (title) el.title = title;
  el.innerHTML = `<span class="pin-dot" style="background:${color}"></span><span class="pin-text">${text}</span>`;

  if (onClick) {
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
  }

  const obj = new CSS2DObject(el);
  obj.userData.isPinLabel = true;
  return obj;
}

/**
 * Toggles visibility of all CSS2D pin labels inside any Three.js Object3D subtree.
 */
export function setLabelsVisible(rootObj, visible) {
  rootObj.traverse((child) => {
    if (child.userData && child.userData.isPinLabel) {
      child.visible = visible && (child.userData.alwaysAllowed !== false);
    }
  });
}
