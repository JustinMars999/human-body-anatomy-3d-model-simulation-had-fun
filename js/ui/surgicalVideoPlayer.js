/**
 * Original 60fps Vector Medical Animation Player ("Educational Video")
 * 100% original clinical illustration animation — zero copyrighted footage, <15 KB!
 * Covers the complete 7-step ZSR Circular Stapler sequence AND Plastibell / Forceps / Sleeve / Dorsal Slit.
 */

const ZSR_STEPS = [
  {
    title: 'Step 1 · Glans Sizing & Local Anesthesia (DPNB)',
    sub: 'Measure glans with sterile sizing ring to choose matching ZSR size. Inject plain 1% Lidocaine (NO adrenaline) at 10 & 2 o\'clock.',
    dur: 4.0,
  },
  {
    title: 'Step 2 · Insert Metallic Inner Bell Over Glans',
    sub: 'Retract foreskin slightly and seat the smooth metallic Inner Bell directly over the glans — acting as a 100% protective shield.',
    dur: 4.5,
  },
  {
    title: 'Step 3 · Pull Foreskin Over Bell & Secure Tie',
    sub: 'Draw the foreskin neatly over the Inner Bell rim and secure the tip to the center stem with a sterile tie.',
    dur: 4.5,
  },
  {
    title: 'Step 4 · Slide White Host Shell & Twist Adjusting Knob',
    sub: 'Mount the sterile white Host Shell / Outer Bell over the stem and rotate the bottom Adjusting Knob clockwise until snugly flush.',
    dur: 5.0,
  },
  {
    title: 'Step 5 · Remove Red Safety Cap & Squeeze Handles (30s)',
    sub: 'Pull off the Red Protective Safety Cap and squeeze both Twin Handles firmly — Circular Blade cuts & titanium staples seal simultaneously!',
    dur: 5.0,
  },
  {
    title: 'Step 6 · Unscrew Knob & Withdraw ZSR Stapler',
    sub: 'Rotate Adjusting Knob counter-clockwise and gently withdraw the Outer Shell & Inner Bell together.',
    dur: 4.0,
  },
  {
    title: 'Step 7 · Post-Op Hemostatic Silicone Ring & Healing',
    sub: 'Excised foreskin is removed; a neat white silicone ring with micro-staples seals the edge and detaches naturally in 10–14 days.',
    dur: 4.5,
  },
];

const GENERAL_STEPS = [
  { title: 'Step 1 · Sterile Prep & Coronal Marking', sub: 'Clean with Chlorhexidine/Povidone-iodine. Mark symmetrical incision line ~5 mm behind the corona.', dur: 4.0 },
  { title: 'Step 2 · Dorsal Penile Nerve Block (DPNB)', sub: 'Inject plain 1% Lidocaine (NEVER with adrenaline!) at 10 & 2 o\'clock at the penile base.', dur: 4.5 },
  { title: 'Step 3 · Protect Glans & Resect Prepuce', sub: 'Shield or palpate glans safely behind clamp/scissors/bell, then resect excess foreskin cleanly.', dur: 5.0 },
  { title: 'Step 4 · Hemostasis & Absorbable Closure', sub: 'Control frenular artery (6 o\'clock) and close outer skin to 5 mm mucosal cuff with 4-0 Vicryl Rapide (or Plastibell ring).', dur: 4.5 },
  { title: 'Step 5 · NHS Recovery (2–6 Weeks)', sub: 'Swelling peaks days 1–3; gentle shower after 48h (no baths ≥ 2 wks); stitches dissolve & full healing in 4–6 weeks.', dur: 4.5 },
];

export class SurgicalVideoPlayer {
  constructor(mountEl, onClose = null) {
    this.mountEl = mountEl;
    this.onClose = onClose;
    this.method = 'stapler_zsr';
    this.playing = false;
    this.time = 0;
    this.rafId = null;
    this.lastTs = 0;
    this.minimized = false;

    this._buildDom();
    this._startLoop();
  }

  _getSteps() {
    return this.method === 'stapler_zsr' ? ZSR_STEPS : GENERAL_STEPS;
  }

  _totalDuration() {
    return this._getSteps().reduce((a, s) => a + s.dur, 0);
  }

  _currentStepInfo() {
    const steps = this._getSteps();
    let acc = 0;
    for (let i = 0; i < steps.length; i++) {
      if (this.time <= acc + steps[i].dur || i === steps.length - 1) {
        const localT = Math.max(0, Math.min(1, (this.time - acc) / steps[i].dur));
        return { index: i, step: steps[i], localT };
      }
      acc += steps[i].dur;
    }
    return { index: 0, step: steps[0], localT: 0 };
  }

  setMethod(method) {
    this.method = method;
    this.time = 0;
    this.playing = true;
    this._renderChapterButtons();
    this._updatePlayBtn();
  }

  setVisible(vis) {
    this.mountEl.style.display = vis ? 'block' : 'none';
    this.playing = vis;
    this._updatePlayBtn();
    if (vis) {
      this.minimized = false;
      this.bodyEl.style.display = 'block';
      this.lastTs = performance.now();
    }
  }

  _buildDom() {
    this.mountEl.innerHTML = `
      <div class="vid-header">
        <div class="vid-title-wrap">
          <span class="vid-badge">ORIGINAL ANIMATION</span>
          <span id="vidHeaderTitle" class="vid-title">ZSR Circular Stapler — Step-by-Step Clinical Video</span>
        </div>
        <button class="chip-btn" id="vidMinBtn" title="Close Video">✕ Close</button>
      </div>
      <div id="vidBody" class="vid-body">
        <canvas id="vidCanvas" width="640" height="250"></canvas>
        <div id="vidSub" class="vid-subtitle">Loading animation...</div>
        <div class="vid-controls">
          <button class="btn btn-primary" id="vidPlayBtn" style="flex:0 0 auto;padding:4px 10px;">⏸ Pause</button>
          <input type="range" id="vidScrub" min="0" max="1000" value="0" />
          <span id="vidClock" class="vid-clock">0:00 / 0:31</span>
        </div>
        <div id="vidChapters" class="vid-chapters"></div>
      </div>
    `;

    this.canvas = this.mountEl.querySelector('#vidCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.subEl = this.mountEl.querySelector('#vidSub');
    this.titleEl = this.mountEl.querySelector('#vidHeaderTitle');
    this.playBtn = this.mountEl.querySelector('#vidPlayBtn');
    this.scrubEl = this.mountEl.querySelector('#vidScrub');
    this.clockEl = this.mountEl.querySelector('#vidClock');
    this.chaptersEl = this.mountEl.querySelector('#vidChapters');
    this.bodyEl = this.mountEl.querySelector('#vidBody');
    this.minBtn = this.mountEl.querySelector('#vidMinBtn');

    this.playBtn.addEventListener('click', () => {
      this.playing = !this.playing;
      this._updatePlayBtn();
    });

    this.scrubEl.addEventListener('input', () => {
      const frac = parseFloat(this.scrubEl.value) / 1000;
      this.time = frac * this._totalDuration();
    });

    this.minBtn.addEventListener('click', () => {
      this.setVisible(false);
      if (this.onClose) this.onClose();
    });

    this._renderChapterButtons();
  }

  _updatePlayBtn() {
    this.playBtn.textContent = this.playing ? '⏸ Pause' : '▶ Play';
  }

  _renderChapterButtons() {
    const steps = this._getSteps();
    const titles = {
      stapler_zsr: 'ZSR Circular Stapler — Original 7-Step Clinical Animation',
      plastibell: 'Plastibell Ring Clamp — Original Step-by-Step Animation',
      forceps_guided: 'Forceps-Guided Circumcision — Original Clinical Animation',
      sleeve_resection: 'Sleeve Resection — Original Clinical Animation',
      dorsal_slit: 'Dorsal Slit Method — Original Clinical Animation',
    };
    this.titleEl.textContent = titles[this.method] || 'Clinical Surgical Animation';

    this.chaptersEl.innerHTML = steps
      .map((s, idx) => `<button class="chip-btn vid-ch-btn" data-ch="${idx}">Step ${idx + 1}</button>`)
      .join('');

    this.chaptersEl.querySelectorAll('[data-ch]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = parseInt(b.dataset.ch, 10);
        let acc = 0;
        for (let i = 0; i < idx; i++) acc += steps[i].dur;
        this.time = acc + 0.05;
      });
    });
  }

  _fmtTime(sec) {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  _drawCallout(ctx, x1, y1, x2, y2, label, color = '#0284c7') {
    ctx.save();
    ctx.font = '600 10.5px Inter, sans-serif';
    const tw = ctx.measureText(label).width;
    const boxW = tw + 12;
    const boxH = 20;

    // Clamp box strictly inside canvas bounds so NO label EVER clips off the edges!
    let bx = x2 < x1 ? x2 - boxW - 2 : x2 + 4;
    bx = Math.max(8, Math.min(ctx.canvas.width - boxW - 8, bx));
    const by = Math.max(32, Math.min(ctx.canvas.height - boxH - 8, y2 - boxH / 2));

    const anchorX = bx + boxW / 2 < x1 ? bx + boxW : bx;
    const anchorY = by + boxH / 2;

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(anchorX, anchorY);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x1, y1, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label, bx + 6, by + 13.5);
    ctx.restore();
  }

  _drawAnatomyBase(ctx, cx, cy, prepuceState = 'intact', cuffOpacity = 1) {
    // Clean medical textbook cross-section diagram (Left = Base, Right = Glans)
    ctx.save();
    // Shaft
    ctx.fillStyle = '#f0c4aa';
    ctx.strokeStyle = '#9c6c56';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cx - 145, cy - 30, 130, 60, 10);
    ctx.fill();
    ctx.stroke();

    // Urethral lumen dashed midline
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 140, cy);
    ctx.lineTo(cx + 52, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glans (smooth rose dome)
    ctx.fillStyle = '#d98a92';
    ctx.strokeStyle = '#9f4f59';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(cx + 18, cy, 42, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Corona ridge line
    ctx.strokeStyle = '#883a44';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 31);
    ctx.quadraticCurveTo(cx - 8, cy, cx - 16, cy + 31);
    ctx.stroke();

    // Foreskin / Prepuce fold depending on stage
    if (prepuceState === 'intact' || prepuceState === 'retracted' || prepuceState === 'over_bell') {
      ctx.fillStyle = `rgba(236, 182, 152, ${0.88 * cuffOpacity})`;
      ctx.strokeStyle = '#9c6c56';
      ctx.lineWidth = 1.8;
      const extX = prepuceState === 'retracted' ? cx + 22 : prepuceState === 'over_bell' ? cx + 78 : cx + 72;
      const spreadY = prepuceState === 'over_bell' ? 40 : 35;

      // Upper fold
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy - 30);
      ctx.quadraticCurveTo(cx + 25, cy - spreadY - 4, extX, cy - (prepuceState === 'over_bell' ? 14 : 18));
      ctx.lineTo(extX - 6, cy - (prepuceState === 'over_bell' ? 8 : 11));
      ctx.quadraticCurveTo(cx + 20, cy - spreadY + 6, cx - 22, cy - 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lower fold
      ctx.beginPath();
      ctx.moveTo(cx - 25, cy + 30);
      ctx.quadraticCurveTo(cx + 25, cy + spreadY + 4, extX, cy + (prepuceState === 'over_bell' ? 14 : 18));
      ctx.lineTo(extX - 6, cy + (prepuceState === 'over_bell' ? 8 : 11));
      ctx.quadraticCurveTo(cx + 20, cy + spreadY - 6, cx - 22, cy + 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawFrame() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const { index, step, localT } = this._currentStepInfo();

    // Crisp clinical studio gradient background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b1526');
    bg.addColorStop(1, '#132642');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle medical grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Top-left step header inside video canvas
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 13px Space Grotesk, Inter, sans-serif';
    ctx.fillText(step.title, 16, 24);

    const cx = 195;
    const cy = 136;

    if (this.method === 'stapler_zsr') {
      this._drawZsrFrame(ctx, cx, cy, index, localT);
    } else {
      this._drawGeneralFrame(ctx, cx, cy, index, localT);
    }

    // Update UI subtitle, scrub bar, clock & chapter highlight
    this.subEl.textContent = step.sub;
    const total = this._totalDuration();
    this.scrubEl.value = Math.round((this.time / total) * 1000);
    this.clockEl.textContent = `${this._fmtTime(this.time)} / ${this._fmtTime(total)}`;
    this.chaptersEl.querySelectorAll('.vid-ch-btn').forEach((b, i) => b.classList.toggle('active', i === index));
  }

  _drawZsrFrame(ctx, cx, cy, idx, t) {
    const ease = 1 - Math.pow(1 - t, 3);

    if (idx === 0) {
      // Step 1: Sizing Ring + DPNB 10 & 2 o'clock Anesthesia
      this._drawAnatomyBase(ctx, cx, cy, 'intact');
      // Blue Sizing Ring measuring glans
      const ringX = cx + 120 - ease * 30;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ringX, cy, 12, 38, 0, 0, Math.PI * 2);
      ctx.stroke();

      // DPNB Numbing glow at base
      ctx.fillStyle = `rgba(34, 211, 238, ${0.22 + Math.sin(t * 6) * 0.1})`;
      ctx.beginPath(); ctx.arc(cx - 115, cy - 34, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 115, cy + 34, 18, 0, Math.PI * 2); ctx.fill();

      this._drawCallout(ctx, cx - 115, cy - 34, cx - 95, 58, 'DPNB (Plain 1% Lidocaine)', '#22d3ee');
      this._drawCallout(ctx, ringX, cy - 38, ringX + 25, 62, 'Glans Sizing Ring', '#38bdf8');
      this._drawCallout(ctx, cx + 40, cy + 32, cx + 60, 215, 'Intact Foreskin', '#f59e0b');
    } else if (idx === 1) {
      // Step 2: Metallic Inner Bell cups cleanly OVER the entire Glans!
      this._drawAnatomyBase(ctx, cx, cy, 'retracted');
      const bellX = cx + 135 - ease * 114; // settles at cx + 21 cupping entire glans!
      this._drawInnerBell(ctx, bellX, cy);
      this._drawCallout(ctx, bellX, cy - 36, bellX + 40, 56, 'Metallic Inner Bell (Shields Glans)', '#38bdf8');
      this._drawCallout(ctx, cx + 18, cy + 28, cx + 10, 218, 'Glans Safely Inside Bell', '#f43f5e');
    } else if (idx === 2) {
      // Step 3: Draw Glans -> Inner Bell -> Foreskin cleanly OVER the outside of Inner Bell -> Sterile Tie!
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      this._drawInnerBell(ctx, cx + 21, cy);
      this._drawPrepuceOverBell(ctx, cx, cy, 0.94);
      const tieW = 18 - ease * 11;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx + 76, cy - tieW);
      ctx.lineTo(cx + 76, cy + tieW);
      ctx.stroke();
      this._drawCallout(ctx, cx + 76, cy - tieW, cx + 120, 56, 'Sterile Tie Secures Foreskin', '#facc15');
      this._drawCallout(ctx, cx + 21, cy + 38, cx + 60, 218, 'Inner Bell Shields Glans 100%', '#38bdf8');
    } else if (idx === 3) {
      // Step 4: Glans -> Inner Bell -> Foreskin OVER Bell -> White Host Shell / Red Outer Bell slides OVER rim!
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      this._drawInnerBell(ctx, cx + 21, cy);
      this._drawPrepuceOverBell(ctx, cx, cy, 0.92);
      const shellX = cx + 215 - ease * 150; // stops cleanly at cx + 65 right over the foreskin cuff!
      this._drawZsrShell(ctx, shellX, cy, true, 0, ease * 6);
      this._drawCallout(ctx, shellX - 14, cy - 42, shellX + 10, 54, 'Outer Bell & Circular Blade', '#ef4444');
      this._drawCallout(ctx, shellX + 165, cy + 26, shellX + 130, 220, 'Twist Adjusting Knob Clockwise', '#facc15');
    } else if (idx === 4) {
      // Step 5: Red Safety Cap OFF & Twin Handles SQUEEZE (Blade Cuts & Staples Seal!)
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      this._drawInnerBell(ctx, cx + 21, cy);
      this._drawPrepuceOverBell(ctx, cx, cy, 0.92 - ease * 0.65);
      const squeeze = ease;
      const capRemoved = t > 0.2;
      this._drawZsrShell(ctx, cx + 65, cy, !capRemoved, squeeze, 0);

      if (t > 0.45) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + 43, cy - 44);
        ctx.lineTo(cx + 43, cy + 44);
        ctx.stroke();
        this._drawCallout(ctx, cx + 43, cy - 44, cx + 70, 54, 'Blade Cuts + Titanium Staples Seal!', '#fde047');
      } else {
        this._drawCallout(ctx, cx + 185, cy - 26, cx + 190, 54, 'Remove Red Safety Cap First', '#ef4444');
      }
      this._drawCallout(ctx, cx + 210, cy + 56 - squeeze * 22, cx + 200, 220, 'Squeeze Handles Firmly (30s)', '#38bdf8');
    } else if (idx === 5) {
      // Step 6: Unscrew Adjusting Knob & Withdraw Stapler Cleanly!
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      this._drawSiliconeStapleRing(ctx, cx - 18, cy);
      const pullX = cx + 55 + ease * 185;
      this._drawInnerBell(ctx, cx + 21 + ease * 185, cy);
      this._drawZsrShell(ctx, pullX, cy, false, 0, -ease * 5);
      this._drawCallout(ctx, pullX + 20, cy - 42, pullX - 20, 54, 'Withdraw Stapler & Inner Bell', '#38bdf8');
      this._drawCallout(ctx, cx - 18, cy + 32, cx + 15, 220, 'Silicone Ring & Staples Sealed!', '#22c55e');
    } else {
      // Step 7: Post-Op Healed Result (Silicone ring detaches naturally in 10–14 days)
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      if (t < 0.55) {
        this._drawSiliconeStapleRing(ctx, cx - 18, cy);
        this._drawCallout(ctx, cx - 18, cy - 34, cx + 20, 56, 'Days 1–10: Silicone Ring (No Stitches)', '#22c55e');
      } else {
        this._drawCallout(ctx, cx - 16, cy - 32, cx + 20, 56, 'Days 10–14: Ring Detaches — Healed!', '#22c55e');
      }
      this._drawCallout(ctx, cx + 30, cy + 28, cx + 55, 218, 'Clean Uncovered Glans & Margin', '#f472b6');
    }
  }

  _drawPrepuceOverBell(ctx, cx, cy, opacity = 0.92) {
    ctx.save();
    ctx.fillStyle = `rgba(236, 182, 152, ${opacity})`;
    ctx.strokeStyle = '#9c6c56';
    ctx.lineWidth = 1.8;
    // Upper foreskin sleeve drawn cleanly OVER the outside of the metallic Inner Bell onto the stem
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 31);
    ctx.quadraticCurveTo(cx + 28, cy - 44, cx + 76, cy - 11);
    ctx.lineTo(cx + 76, cy - 5);
    ctx.quadraticCurveTo(cx + 28, cy - 36, cx - 20, cy - 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lower foreskin sleeve
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 31);
    ctx.quadraticCurveTo(cx + 28, cy + 44, cx + 76, cy + 11);
    ctx.lineTo(cx + 76, cy + 5);
    ctx.quadraticCurveTo(cx + 28, cy + 36, cx - 20, cy + 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawInnerBell(ctx, x, cy) {
    ctx.save();
    // Concave metallic bell cupping smoothly OVER the glans (opening left, rounded nose right!)
    const g = ctx.createLinearGradient(x - 36, cy - 36, x + 44, cy + 36);
    g.addColorStop(0, '#e2e8f0');
    g.addColorStop(0.55, '#94a3b8');
    g.addColorStop(1, '#475569');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 34, cy - 35);
    ctx.lineTo(x + 8, cy - 35);
    ctx.arc(x + 8, cy, 35, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x - 34, cy + 35);
    ctx.quadraticCurveTo(x - 22, cy, x - 34, cy - 35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center metallic threaded stem extending right
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 42, cy - 5, 130, 10);
    ctx.restore();
  }

  _drawZsrShell(ctx, x, cy, showSafetyCap, squeeze, knobSpin) {
    ctx.save();
    // Red Outer Bell Rim (left end facing glans)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x - 22, cy - 42, 16, 84);

    // White Host Shell / Body
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 6, cy - 40);
    ctx.lineTo(x + 88, cy - 22);
    ctx.lineTo(x + 88, cy + 22);
    ctx.lineTo(x - 6, cy + 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Neck
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 88, cy - 16, 30, 32);

    // Red Safety Cap
    if (showSafetyCap) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(x + 112, cy - 22, 22, 44, 5);
      ctx.fill();
    }

    // Bottom Adjusting Knob (rotates visually with hatch bars!)
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.roundRect(x + 138, cy - 24, 48, 48, 8);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    const stripeOff = (knobSpin * 8) % 16;
    ctx.beginPath();
    ctx.moveTo(x + 148, cy - 16 + stripeOff);
    ctx.lineTo(x + 178, cy - 16 + stripeOff);
    ctx.stroke();

    // Twin Pivoting Ergonomic Handles (squeeze inward!)
    const spread = 56 - squeeze * 26;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 95, cy - 18);
    ctx.lineTo(x + 172, cy - spread);
    ctx.moveTo(x + 95, cy + 18);
    ctx.lineTo(x + 172, cy + spread);
    ctx.stroke();
    ctx.restore();
  }

  _drawSiliconeStapleRing(ctx, x, cy) {
    ctx.save();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, cy - 33);
    ctx.lineTo(x, cy + 33);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    for (let y = -26; y <= 26; y += 13) {
      ctx.fillRect(x - 2, cy + y - 2, 4, 4);
    }
    ctx.restore();
  }

  _drawGeneralFrame(ctx, cx, cy, idx, t) {
    const ease = 1 - Math.pow(1 - t, 3);
    if (idx === 0) {
      this._drawAnatomyBase(ctx, cx, cy, 'intact');
      ctx.strokeStyle = '#6366f1';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 18, cy - 38); ctx.lineTo(cx - 18, cy + 38); ctx.stroke();
      ctx.setLineDash([]);
      this._drawCallout(ctx, cx - 18, cy - 38, cx + 10, 56, 'Surgical Marking Line (Corona)', '#818cf8');
    } else if (idx === 1) {
      this._drawAnatomyBase(ctx, cx, cy, 'intact');
      ctx.fillStyle = `rgba(34, 211, 238, ${0.25 + Math.sin(t * 6) * 0.1})`;
      ctx.beginPath(); ctx.arc(cx - 115, cy - 34, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 115, cy + 34, 18, 0, Math.PI * 2); ctx.fill();
      this._drawCallout(ctx, cx - 115, cy - 34, cx - 80, 56, 'DPNB: Plain 1% Lidocaine (NO Adrenaline)', '#22d3ee');
    } else if (idx === 2) {
      this._drawAnatomyBase(ctx, cx, cy, this.method === 'plastibell' ? 'over_bell' : 'intact', 1 - ease * 0.45);
      if (this.method === 'plastibell') {
        this._drawInnerBell(ctx, cx + 30, cy);
        this._drawCallout(ctx, cx + 30, cy - 36, cx + 60, 56, 'Plastibell Protective Dome & Silk Tie', '#38bdf8');
      } else {
        const cutY = cy - 48 + ease * 96;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx + 66, cy - 45); ctx.lineTo(cx + 66, cy + 45); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(cx + 72, cutY, 5, 0, Math.PI * 2); ctx.fill();
        this._drawCallout(ctx, cx + 66, cy - 45, cx + 95, 56, 'Glans Shielded · Controlled Resection', '#fde047');
      }
    } else if (idx === 3) {
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      if (this.method === 'plastibell') {
        this._drawInnerBell(ctx, cx + 30, cy);
        this._drawCallout(ctx, cx + 30, cy - 36, cx + 60, 56, 'Days 1–7: Plastibell Stays On (Zero Stitches)', '#22c55e');
      } else {
        ctx.fillStyle = '#fde047';
        for (let y = -28; y <= 28; y += 11) ctx.fillRect(cx - 22, cy + y, 8, 2.5);
        this._drawCallout(ctx, cx - 18, cy - 32, cx + 10, 56, '4-0 Vicryl Rapide Absorbable Sutures', '#22c55e');
      }
    } else {
      this._drawAnatomyBase(ctx, cx, cy, 'after');
      this._drawCallout(ctx, cx - 16, cy - 32, cx + 15, 56, 'NHS Full Healing (4–6 Wks) · Clean Margin', '#22c55e');
      this._drawCallout(ctx, cx + 30, cy + 28, cx + 55, 215, 'Glans Permanently Uncovered', '#f472b6');
    }
  }

  _startLoop() {
    this.lastTs = performance.now();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;

      if (this.mountEl.style.display === 'none' || this.minimized) return;

      if (this.playing) {
        const total = this._totalDuration();
        this.time = (this.time + dt) % total;
      }
      this._drawFrame();
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
