import * as THREE from 'three';

function makeCanvas(w = 256, h = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

let cached = null;

export function getMedicalTextures() {
  if (cached) return cached;

  // 1. Striated Muscle Fiber Texture
  const muscle = makeCanvas(256, 256);
  {
    const { ctx, canvas } = muscle;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#d8c4b8'); // tendon top blend
    grad.addColorStop(0.14, '#a83333');
    grad.addColorStop(0.5, '#bf3d3d');
    grad.addColorStop(0.86, '#9c2d2d');
    grad.addColorStop(1, '#d8c4b8'); // tendon bottom blend
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Parallel striated muscle fibers
    for (let x = 0; x < 256; x += 3) {
      const alpha = 0.08 + Math.random() * 0.16;
      ctx.strokeStyle = x % 6 === 0 ? `rgba(255, 195, 185, ${alpha})` : `rgba(65, 12, 12, ${alpha})`;
      ctx.lineWidth = 1 + Math.random() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + Math.sin(x * 0.1) * 4, 85, x - Math.sin(x * 0.1) * 4, 170, x, 256);
      ctx.stroke();
    }
    // Subtle cross-striations
    for (let y = 0; y < 256; y += 6) {
      ctx.fillStyle = 'rgba(255, 220, 210, 0.04)';
      ctx.fillRect(0, y, 256, 2);
    }
    muscle.tex = new THREE.CanvasTexture(canvas);
    muscle.tex.wrapS = THREE.RepeatWrapping;
    muscle.tex.wrapT = THREE.RepeatWrapping;
    muscle.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 2. Bone Organic Texture
  const bone = makeCanvas(256, 256);
  {
    const { ctx, canvas } = bone;
    ctx.fillStyle = '#ece4d3';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 1 + Math.random() * 5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(210, 198, 175, 0.15)' : 'rgba(255, 252, 245, 0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.5, r * 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    bone.tex = new THREE.CanvasTexture(canvas);
    bone.tex.wrapS = THREE.RepeatWrapping;
    bone.tex.wrapT = THREE.RepeatWrapping;
    bone.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 3. Brain Cortex (Gyri & Sulci) Texture
  const brain = makeCanvas(256, 256);
  {
    const { ctx, canvas } = brain;
    ctx.fillStyle = '#e5b3a8';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 85; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 10 + Math.random() * 22;
      ctx.strokeStyle = 'rgba(138, 72, 68, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(x, y, r, Math.random() * Math.PI, Math.random() * Math.PI + Math.PI * 1.1);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 224, 215, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 2, y + 2, r * 0.85, Math.random() * Math.PI, Math.random() * Math.PI + Math.PI);
      ctx.stroke();
    }
    brain.tex = new THREE.CanvasTexture(canvas);
    brain.tex.wrapS = THREE.RepeatWrapping;
    brain.tex.wrapT = THREE.RepeatWrapping;
    brain.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 4. Lung Lobular Texture
  const lung = makeCanvas(256, 256);
  {
    const { ctx, canvas } = lung;
    ctx.fillStyle = '#d98892';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 4 + Math.random() * 10;
      ctx.strokeStyle = 'rgba(128, 58, 70, 0.22)';
      ctx.fillStyle = i % 3 === 0 ? 'rgba(240, 175, 185, 0.2)' : 'rgba(195, 102, 118, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    lung.tex = new THREE.CanvasTexture(canvas);
    lung.tex.wrapS = THREE.RepeatWrapping;
    lung.tex.wrapT = THREE.RepeatWrapping;
    lung.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 5. Soft Radial Glow Particle Sprite
  const glow = makeCanvas(128, 128);
  {
    const { ctx, canvas } = glow;
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    glow.tex = new THREE.CanvasTexture(canvas);
  }

  cached = {
    muscle: muscle.tex,
    bone: bone.tex,
    brain: brain.tex,
    lung: lung.tex,
    glow: glow.tex,
  };
  return cached;
}
