// Procedural WebAudio: engine, wind, chimes, warnings, dawn birds.
// Starts on first input; no audio files, no network.
export class Sound {
  constructor() { this.ctx = null; this.muted = false; this.birdTimer = 4; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.5;
    this.master.connect(c.destination);
    // Engine: two detuned oscillators through a lowpass, pitch = throttle.
    this.engGain = c.createGain(); this.engGain.gain.value = 0.0;
    const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 540;
    this.osc1 = c.createOscillator(); this.osc1.type = 'sawtooth';
    this.osc2 = c.createOscillator(); this.osc2.type = 'square';
    this.osc1.connect(filt); this.osc2.connect(filt);
    filt.connect(this.engGain); this.engGain.connect(this.master);
    this.osc1.start(); this.osc2.start();
    // Wind: filtered noise, gain follows airspeed.
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    src.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
    src.start();
  }
  update(throttle, speedKt, flying, dt = 0.016) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, rpm = 52 + throttle * 88 + speedKt * 0.12;
    this.osc1.frequency.setTargetAtTime(rpm, t, 0.08);
    this.osc2.frequency.setTargetAtTime(rpm * 1.5 + 3, t, 0.08);
    this.engGain.gain.setTargetAtTime(flying && !this.muted ? 0.05 + throttle * 0.075 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(
      flying && !this.muted ? Math.min(0.16, speedKt / 900) : 0, t, 0.15);
    // Occasional dawn birdsong under the engine note.
    this.birdTimer -= dt;
    if (this.birdTimer < 0) {
      this.birdTimer = 5 + Math.random() * 7;
      if (flying && !this.muted) {
        const base = 2600 + Math.random() * 900;
        this.tone(base, 0.09, 'sine', 0.025, 0, 700);
        this.tone(base + 300, 0.08, 'sine', 0.02, 0.13, -500);
        this.tone(base + 150, 0.12, 'sine', 0.018, 0.26, 600);
      }
    }
  }
  tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slide = 0) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chime() { this.tone(880, 0.35, 'sine', 0.18); this.tone(1318, 0.5, 'sine', 0.16, 0.09); this.tone(1760, 0.6, 'sine', 0.1, 0.18); }
  beep() { this.tone(1175, 0.13, 'square', 0.05); }
  thud() { this.tone(72, 0.32, 'sine', 0.4, 0, -38); }
  crash() { this.tone(160, 0.7, 'sawtooth', 0.25, 0, -130); this.thud(); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.18, i * 0.13)); }
}
