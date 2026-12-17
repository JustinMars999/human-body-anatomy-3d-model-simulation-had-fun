import * as THREE from 'three';

/**
 * Creates a crisp clickable textbook callout pin managed by MaleAnatomyEngine's
 * collision-free screen-space layout + SVG leader-line renderer.
 * Hovering any pin immediately displays its Name, Tissue Type, Key Cells, and Function!
 */
export function makeClinicalPin(text, { color = '#0369a1', detail = '', key = '', anchor = null, onClick = null } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pin-label pin-managed';
  btn.innerHTML = `<span class="pin-dot" style="background:${color}"></span><span>${text}</span>`;

  btn.addEventListener('pointerenter', (e) => {
    window.dispatchEvent(
      new CustomEvent('male-atlas-hover', {
        detail: { title: text, key, body: detail, x: e.clientX, y: e.clientY },
      })
    );
  });
  btn.addEventListener('pointermove', (e) => {
    window.dispatchEvent(
      new CustomEvent('male-atlas-hover', {
        detail: { title: text, key, body: detail, x: e.clientX, y: e.clientY },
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

  // Lightweight 3D marker Object3D (DOM element positioned by MaleAnatomyEngine with collision avoidance!)
  const obj = new THREE.Object3D();
  obj.userData.isPinLabel = true;
  obj.userData.pinKey = key;
  obj.userData.pinColor = color;
  obj.userData.pinElement = btn;
  if (Array.isArray(anchor) && anchor.length === 3) {
    obj.userData.anchorLocal = new THREE.Vector3(anchor[0], anchor[1], anchor[2]);
  }
  return obj;
}

export function setGroupLabelsVisible(group, visible) {
  if (!group) return;
  group.traverse((child) => {
    if (child.userData && child.userData.isPinLabel) {
      const show = Boolean(visible) && child.userData.forceHidden !== true;
      child.visible = show;
      if (child.userData.pinElement && !show) {
        child.userData.pinElement.style.display = 'none';
      }
    }
  });
}
