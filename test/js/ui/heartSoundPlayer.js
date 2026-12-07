/**
 * 100% Pure Web Audio API Bedside Stethoscope Synthesizer & Phonocardiogram Renderer (0 KB external audio!)
 * Synthesizes authentic S1 ("Lub"), S2 ("Dub"), Opening Snap, and turbulent murmur envelopes
 * for Normal, Aortic Stenosis (AS), Mitral Regurgitation (MR), Aortic Regurgitation (AR), and Mitral Stenosis (MS).
 */

export const HEART_MURMURS = [
  {
    id: 'normal',
    short: 'Normal S1·S2',
    name: 'Normal Heart Sounds (S1 · S2)',
    site: 'All 4 Valve Areas (APTM)',
    timing: 'Crisp S1 (Mitral/Tricuspid shut) · S2 (Aortic/Pulmonary shut)',
    radiates: 'No pathological murmur · Silent systole & diastole',
    pearl: 'Remember auscultation sites ("All Physicians Take Money"): Aortic R2 · Pulmonic L2 · Tricuspid L4 · Mitral Apex L5 MCL.',
  },
  {
    id: 'as',
    short: 'Aortic Stenosis',
    name: 'Aortic Stenosis (Ejection Systolic)',
    site: 'Right 2nd Intercostal Space (Aortic Area)',
    timing: 'Crescendo–Decrescendo DIAMOND murmur between S1 & S2',
    radiates: 'Radiates to CAROTIDS · Slow-rising pulse · Narrow pulse pressure',
    pearl: 'Classic "SAD" Triad: Syncope · Angina · Dyspnea (calcific degeneration in elderly or bicuspid aortic valve in younger adults!).',
  },
  {
    id: 'mr',
    short: 'Mitral Regurg.',
    name: 'Mitral Regurgitation (Pansystolic)',
    site: 'Apex (Left 5th Intercostal Space, Mid-Clavicular Line)',
    timing: 'Holosystolic / Pansystolic FLAT murmur spanning S1 → S2',
    radiates: 'Radiates to LEFT AXILLA · Soft S1 · Displaced apex beat',
    pearl: 'Best heard with diaphragm at the apex in left lateral decubitus; causes include mitral valve prolapse, papillary muscle rupture post-MI & endocarditis.',
  },
  {
    id: 'ar',
    short: 'Aortic Regurg.',
    name: 'Aortic Regurgitation (Early Diastolic)',
    site: 'Left 3rd–4th Sternal Border (Erb’s Point)',
    timing: 'High-pitched Early Diastolic DECRESCENDO blowing murmur after S2',
    radiates: 'Leaning FORWARD in full expiration · Wide pulse pressure',
    pearl: 'Classic Bounding "Water-Hammer" (Corrigan) collapsing pulse & Austin Flint rumble; causes include aortic root dilation, Marfan & endocarditis.',
  },
  {
    id: 'ms',
    short: 'Mitral Stenosis',
    name: 'Mitral Stenosis (Mid-Diastolic Rumble)',
    site: 'Apex (Bell of Stethoscope · Left Lateral Decubitus)',
    timing: 'Loud S1 + Sharp OPENING SNAP + Mid-Diastolic Rumbling murmur',
    radiates: 'Localized to Apex · Malar flush · Atrial Fibrillation!',
    pearl: 'Almost always secondary to Rheumatic Heart Disease; left atrial enlargement can compress the recurrent laryngeal nerve (Ortner syndrome)!',
  },
];

export class HeartSoundPlayer {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.playing = false;
    this.murmurId = 'normal';
    this.noiseBuf = null;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  _thump(t, freq, gainVal, dur = 0.09) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq * 0.45), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(gainVal, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  _murmurNoise(t, dur, bpFreq, q, shape = 'flat', peak = 0.16) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(bpFreq, t);
    filt.Q.setValueAtTime(q, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    if (shape === 'diamond') {
      g.gain.linearRampToValueAtTime(peak, t + dur * 0.5);
      g.gain.linearRampToValueAtTime(0.001, t + dur);
    } else if (shape === 'decrescendo') {
      g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    } else {
      g.gain.linearRampToValueAtTime(peak, t + 0.025);
      g.gain.setValueAtTime(peak, t + Math.max(0.03, dur - 0.03));
      g.gain.linearRampToValueAtTime(0.001, t + dur);
    }
    src.connect(filt).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  _playBeat() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.03;
    const id = this.murmurId;
    // S1 ("Lub") at t0, S2 ("Dub") at t0 + 0.30s
    this._thump(t0, id === 'ms' ? 88 : 66, id === 'ms' ? 0.45 : id === 'mr' ? 0.22 : 0.38, 0.095);
    this._thump(t0 + 0.30, 96, id === 'as' ? 0.22 : 0.32, 0.075);

    if (id === 'as') {
      this._murmurNoise(t0 + 0.04, 0.24, 340, 1.4, 'diamond', 0.22);
    } else if (id === 'mr') {
      this._murmurNoise(t0 + 0.02, 0.28, 460, 1.2, 'flat', 0.18);
    } else if (id === 'ar') {
      this._murmurNoise(t0 + 0.32, 0.34, 720, 1.8, 'decrescendo', 0.15);
    } else if (id === 'ms') {
      // Sharp Opening Snap + Low-Pitched Mid-Diastolic Rumble!
      this._thump(t0 + 0.38, 190, 0.22, 0.025);
      this._murmurNoise(t0 + 0.40, 0.32, 165, 1.8, 'decrescendo', 0.22);
    }
  }

  start(murmurId) {
    this.murmurId = murmurId || this.murmurId;
    this.stop();
    if (!this._ensureCtx()) return false;
    this.playing = true;
    this._playBeat();
    this.timer = setInterval(() => {
      if (this.playing) this._playBeat();
    }, 860);
    return true;
  }

  setMurmur(murmurId) {
    this.murmurId = murmurId;
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

/**
 * Renders a crisp textbook Phonocardiogram waveform for the selected heart murmur!
 */
export function drawPhonocardiogram(canvas, murmurId = 'normal') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const mid = H * 0.52;

  ctx.fillStyle = '#07111a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
  ctx.lineWidth = 1;
  for (let gx = 20; gx < W; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }

  // Baseline
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();

  const drawCycle = (ox, cw) => {
    const s1x = ox + cw * 0.12;
    const s2x = ox + cw * 0.48;

    // S1 Spike
    const s1H = murmurId === 'ms' ? 22 : murmurId === 'mr' ? 12 : 18;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(s1x - 2, mid - s1H * 0.6); ctx.lineTo(s1x, mid + s1H); ctx.lineTo(s1x + 2, mid - s1H); ctx.lineTo(s1x + 4, mid);
    ctx.stroke();

    // S2 Spike
    const s2H = murmurId === 'as' ? 10 : 15;
    ctx.beginPath();
    ctx.moveTo(s2x - 2, mid - s2H * 0.7); ctx.lineTo(s2x, mid + s2H); ctx.lineTo(s2x + 2, mid - s2H * 0.8); ctx.lineTo(s2x + 4, mid);
    ctx.stroke();

    // Murmur Acoustic Envelope
    const drawEnv = (x0, x1, shape, col) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.fillStyle = col.replace('1)', '0.26)');
      ctx.lineWidth = 1.2;
      const steps = 28;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = x0 + (x1 - x0) * u;
        const amp =
          shape === 'diamond' ? Math.sin(u * Math.PI) * 16
          : shape === 'decrescendo' ? (1 - u * 0.88) * 14
          : 12.5;
        const jitter = (i % 2 === 0 ? 1 : -1) * amp;
        if (i === 0) ctx.moveTo(x, mid + jitter);
        else ctx.lineTo(x, mid + jitter);
      }
      ctx.stroke();
      ctx.restore();
    };

    if (murmurId === 'as') {
      drawEnv(s1x + 6, s2x - 5, 'diamond', 'rgba(245, 158, 11, 1)');
    } else if (murmurId === 'mr') {
      drawEnv(s1x + 3, s2x - 2, 'flat', 'rgba(248, 113, 113, 1)');
    } else if (murmurId === 'ar') {
      drawEnv(s2x + 4, ox + cw * 0.88, 'decrescendo', 'rgba(56, 189, 248, 1)');
    } else if (murmurId === 'ms') {
      // Opening Snap tick + diastolic rumble!
      const osX = s2x + cw * 0.08;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(osX, mid - 12); ctx.lineTo(osX, mid + 10); ctx.stroke();
      drawEnv(osX + 3, ox + cw * 0.94, 'decrescendo', 'rgba(192, 132, 252, 1)');
    }

    // Labels S1 & S2
    ctx.font = '700 8.5px JetBrains Mono, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('S1', s1x + 1, H - 5);
    ctx.fillText('S2', s2x + 1, H - 5);
  };

  drawCycle(6, (W - 12) * 0.5);
  drawCycle(6 + (W - 12) * 0.5, (W - 12) * 0.5);
}
