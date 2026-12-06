import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { lookupStructureInfo } from '../data/structureFunctions.js?v=37';

/**
 * Compactly formats a 3D pin pill title so floating textbook callouts stay short & scannable
 * (full clinical description & function are shown immediately on Hover & Click!).
 */
function formatPinPillText(text) {
  const s = String(text || '').trim();
  if (s.length <= 34) return s;
  // Keep crisp short name before verbose parenthetical notes if over 34 chars
  const parenIdx = s.indexOf('(');
  if (parenIdx >= 4 && parenIdx <= 34) {
    return s.slice(0, parenIdx).trim();
  }
  return s.slice(0, 33).trim() + '…';
}

/**
 * Creates a clean, clickable medical textbook callout pin attached directly to a 3D point.
 * - Hovering any pin immediately displays its live Textbook Callout (Name + Category + Function).
 * - Clicking any pin opens the full Structure & Function Study Card.
 */
export function makePinLabel(text, { color = '#0284c7', sub = false, onClick = null, title = '', fn = '' } = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = sub ? 'pin-label pin-sub' : 'pin-label';
  const shortText = formatPinPillText(text);
  const fullLabel = title || text;
  el.dataset.fullLabel = fullLabel;
  if (fn) el.dataset.pinFn = fn;
  el.dataset.pinColor = color;
  el.innerHTML = `<span class="pin-dot" style="background:${color}"></span><span class="pin-text">${shortText}</span>`;

  // Instant hover textbook preview on EVERY 3D pin!
  el.addEventListener('pointerenter', (e) => {
    const info = lookupStructureInfo(fullLabel, el.dataset.pinFn || null);
    window.dispatchEvent(new CustomEvent('anatolab-pin-hover', {
      detail: { ...info, color, x: e.clientX, y: e.clientY }
    }));
  });
  el.addEventListener('pointermove', (e) => {
    const info = lookupStructureInfo(fullLabel, el.dataset.pinFn || null);
    window.dispatchEvent(new CustomEvent('anatolab-pin-hover', {
      detail: { ...info, color, x: e.clientX, y: e.clientY }
    }));
  });
  el.addEventListener('pointerleave', () => {
    window.dispatchEvent(new CustomEvent('anatolab-pin-hover', { detail: null }));
  });

  if (onClick) {
    el.addEventListener('pointerdown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
  }

  const obj = new CSS2DObject(el);
  obj.userData.isPinLabel = true;
  obj.userData.pinColor = color;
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
