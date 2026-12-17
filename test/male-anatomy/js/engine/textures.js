import * as THREE from 'three';

let texCache = null;

function createCanvas(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

/**
 * High-resolution 512×512 procedural medical PBR albedo + bump maps (0 KB disk storage!).
 * Generates realistic skin pores, subtle venous micro-vasculature, scrotal dartos rugae,
 * striated skeletal muscle fibers, fibrous tunica albuginea, cortical bone, and OR surgical drape.
 */
export function getClinicalTextures() {
  if (texCache) return texCache;

  // 1. Realistic Medical Atlas Skin Albedo + Micro-Grain Bump Map
  const skin = createCanvas(512, 512);
  const skinBump = createCanvas(512, 512);
  {
    const { c, ctx } = skin;
    const { c: bc, ctx: bctx } = skinBump;
    const g = ctx.createLinearGradient(0, 0, 512, 512);
    g.addColorStop(0, '#e3b094');
    g.addColorStop(0.45, '#dba487');
    g.addColorStop(1, '#d3997c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Subtle organic skin tone mottling
    for (let i = 0; i < 120; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 14 + Math.random() * 44;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, i % 2 === 0 ? 'rgba(176, 102, 82, 0.045)' : 'rgba(255, 228, 210, 0.04)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine subcutaneous dorsal/superficial veins (very subtle medical realism)
    for (let v = 0; v < 7; v++) {
      ctx.strokeStyle = 'rgba(105, 98, 128, 0.08)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let vx = Math.random() * 512;
      ctx.moveTo(vx, 0);
      for (let vy = 0; vy <= 512; vy += 32) {
        vx += Math.sin(vy * 0.03 + v) * 8;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }

    // Fine skin creases & pores
    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const a = 0.03 + Math.random() * 0.04;
      ctx.fillStyle = i % 2 === 0 ? `rgba(145,82,64,${a})` : `rgba(255,236,224,${a})`;
      ctx.fillRect(x, y, 2, 2);

      bctx.fillStyle = i % 2 === 0 ? 'rgba(100,100,100,0.22)' : 'rgba(165,165,165,0.20)';
      bctx.fillRect(x, y, 2.2, 1.5);
    }

    skin.tex = new THREE.CanvasTexture(c);
    skin.tex.wrapS = skin.tex.wrapT = THREE.RepeatWrapping;
    skin.tex.repeat.set(2, 2);
    skin.tex.colorSpace = THREE.SRGBColorSpace;

    skinBump.tex = new THREE.CanvasTexture(bc);
    skinBump.tex.wrapS = skinBump.tex.wrapT = THREE.RepeatWrapping;
    skinBump.tex.repeat.set(2, 2);
  }

  // 2. Realistic Anatomical Glans Mucosa Albedo (Deeper vascular corona band + subtle mottled mucosal tone!)
  const glans = createCanvas(512, 512);
  {
    const { c, ctx } = glans;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#b56072'); // Recessed coronal sulcus deeper shade
    g.addColorStop(0.16, '#c46c7d'); // Vascular corona ridge
    g.addColorStop(0.40, '#d2838f'); // Mid glans dome
    g.addColorStop(0.84, '#d8909a'); // Distal glans
    g.addColorStop(1.0, '#ba6677'); // Subtle meatal rim tint
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 6 + Math.random() * 24;
      const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
      rg.addColorStop(0, i % 3 === 0 ? 'rgba(155,62,82,0.065)' : 'rgba(250,210,216,0.055)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine micro-capillary stippling for authentic textbook mucosa texture
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(145,54,72,0.045)' : 'rgba(255,228,232,0.04)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    glans.tex = new THREE.CanvasTexture(c);
    glans.tex.wrapS = glans.tex.wrapT = THREE.RepeatWrapping;
    glans.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 3. Rugose Scrotal Skin Albedo + Strong Dartos Rugae Bump Map
  const scrotum = createCanvas(512, 512);
  const scrotumBump = createCanvas(512, 512);
  {
    const { c, ctx } = scrotum;
    const { c: bc, ctx: bctx } = scrotumBump;
    ctx.fillStyle = '#cf9478';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#787878';
    bctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 9) {
      ctx.strokeStyle = 'rgba(115, 62, 44, 0.22)';
      ctx.lineWidth = 3.2;
      bctx.strokeStyle = '#383838';
      bctx.lineWidth = 3.8;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(0, y);
      bctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 24) {
        const dy = Math.sin(x * 0.045 + y * 0.14) * 3.8 + Math.cos(x * 0.09 - y * 0.08) * 1.6;
        ctx.lineTo(x, y + dy);
        bctx.lineTo(x, y + dy);
      }
      ctx.stroke();
      bctx.stroke();

      ctx.strokeStyle = 'rgba(255, 224, 204, 0.14)';
      ctx.lineWidth = 1.6;
      bctx.strokeStyle = '#c8c8c8';
      bctx.lineWidth = 2.4;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(0, y + 3.5);
      bctx.moveTo(0, y + 3.5);
      for (let x = 0; x <= 512; x += 24) {
        const dy = Math.sin(x * 0.045 + y * 0.14) * 3.8;
        ctx.lineTo(x, y + 3.5 + dy);
        bctx.lineTo(x, y + 3.5 + dy);
      }
      ctx.stroke();
      bctx.stroke();
    }

    scrotum.tex = new THREE.CanvasTexture(c);
    scrotum.tex.wrapS = scrotum.tex.wrapT = THREE.RepeatWrapping;
    scrotum.tex.repeat.set(2, 2);
    scrotum.tex.colorSpace = THREE.SRGBColorSpace;

    scrotumBump.tex = new THREE.CanvasTexture(bc);
    scrotumBump.tex.wrapS = scrotumBump.tex.wrapT = THREE.RepeatWrapping;
    scrotumBump.tex.repeat.set(2, 2);
  }

  // 4. Striated Cremaster / Perineal Skeletal Muscle Albedo + Fiber Bump
  const muscle = createCanvas(512, 512);
  const muscleBump = createCanvas(512, 512);
  {
    const { c, ctx } = muscle;
    const { c: bc, ctx: bctx } = muscleBump;
    ctx.fillStyle = '#a93535';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 4) {
      const a = 0.14 + Math.random() * 0.16;
      ctx.strokeStyle = x % 8 === 0 ? `rgba(255,205,195,${a})` : `rgba(68,14,14,${a})`;
      ctx.lineWidth = 1.6;
      bctx.strokeStyle = x % 8 === 0 ? '#bcbcbc' : '#4a4a4a';
      bctx.lineWidth = 1.8;
      ctx.beginPath();
      bctx.beginPath();
      ctx.moveTo(x, 0);
      bctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512);
      bctx.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512);
      ctx.stroke();
      bctx.stroke();
    }
    muscle.tex = new THREE.CanvasTexture(c);
    muscle.tex.wrapS = muscle.tex.wrapT = THREE.RepeatWrapping;
    muscle.tex.colorSpace = THREE.SRGBColorSpace;
    muscleBump.tex = new THREE.CanvasTexture(bc);
    muscleBump.tex.wrapS = muscleBump.tex.wrapT = THREE.RepeatWrapping;
  }

  // 5. Cortical Bone Ivory Texture
  const bone = createCanvas(256, 256);
  {
    const { c, ctx } = bone;
    ctx.fillStyle = '#ece4d2';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(200,188,164,0.18)' : 'rgba(255,252,244,0.22)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * 256, Math.random() * 256, 2, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    bone.tex = new THREE.CanvasTexture(c);
    bone.tex.wrapS = bone.tex.wrapT = THREE.RepeatWrapping;
    bone.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 6. Sterile Teal OR Surgical Drape
  const drape = createCanvas(128, 128);
  {
    const { c, ctx } = drape;
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 128; i += 4) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
    }
    drape.tex = new THREE.CanvasTexture(c);
    drape.tex.wrapS = drape.tex.wrapT = THREE.RepeatWrapping;
    drape.tex.repeat.set(6, 6);
    drape.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 7. Pearly Fibrous Tunica Albuginea + Branching Tunica Vasculosa Capillaries (Plate 2, 3, 9!)
  const albuginea = createCanvas(512, 512);
  {
    const { c, ctx } = albuginea;
    const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 320);
    g.addColorStop(0, '#f7ecee');
    g.addColorStop(1, '#e8d2d7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 38; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(185, 58, 76, 0.24)' : 'rgba(92, 112, 168, 0.16)';
      ctx.lineWidth = 1.0 + Math.random() * 1.1;
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 62;
        y += (Math.random() - 0.5) * 62;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    albuginea.tex = new THREE.CanvasTexture(c);
    albuginea.tex.wrapS = albuginea.tex.wrapT = THREE.RepeatWrapping;
    albuginea.tex.colorSpace = THREE.SRGBColorSpace;
  }

  // 8. Erectile Cavernosal Trabecular Sinusoids (visible in cross-section!)
  const cavernosa = createCanvas(256, 256);
  {
    const { c, ctx } = cavernosa;
    ctx.fillStyle = '#8e2d45';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(195,88,108,0.34)' : 'rgba(65,14,28,0.42)';
      ctx.beginPath();
      ctx.ellipse(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 6, 2 + Math.random() * 5, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    cavernosa.tex = new THREE.CanvasTexture(c);
    cavernosa.tex.wrapS = cavernosa.tex.wrapT = THREE.RepeatWrapping;
    cavernosa.tex.colorSpace = THREE.SRGBColorSpace;
  }

  texCache = {
    skin: skin.tex,
    skinBump: skinBump.tex,
    glans: glans.tex,
    scrotum: scrotum.tex,
    scrotumBump: scrotumBump.tex,
    muscle: muscle.tex,
    muscleBump: muscleBump.tex,
    bone: bone.tex,
    drape: drape.tex,
    albuginea: albuginea.tex,
    cavernosa: cavernosa.tex,
  };
  return texCache;
}
