// All sound is synthesized with WebAudio — no audio files, no
// network. A soft pad chord drifts under birdsong by day and crickets
// by night; pickups chime, quests fanfare, the cart rattles.

class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.ambientTimer = 0;
    this.chordStep = 0;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.08, freq = 800, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  step(swim) { this.noise(0.07, swim ? 0.05 : 0.025, swim ? 500 : 300); }
  pickup() { this.tone(880, 0.16, 'sine', 0.14); this.tone(1318, 0.24, 'sine', 0.12, null, 0.07); }
  coin() { this.tone(1568, 0.1, 'square', 0.05); this.tone(2093, 0.2, 'square', 0.045, null, 0.06); }
  talk() { this.tone(520, 0.09, 'triangle', 0.1, 640); }
  enterVehicle() { this.noise(0.16, 0.09, 420); this.tone(196, 0.18, 'triangle', 0.1); }
  beacon() { this.noise(0.5, 0.1, 900); this.tone(392, 0.5, 'triangle', 0.12); this.tone(587, 0.6, 'triangle', 0.1, null, 0.12); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.14, null, i * 0.11));
    this.coin();
  }
  splash() { this.noise(0.22, 0.07, 700); }
  thud() { this.noise(0.12, 0.1, 220); }

  // Called every frame; keeps a slow chord pad and wildlife going.
  ambient(dt, timeOfDay, driving) {
    if (!this.ctx || this.muted) return;
    this.ambientTimer -= dt;
    if (driving && Math.random() < dt * 6) this.noise(0.05, 0.02, 500);
    if (this.ambientTimer > 0) return;
    this.ambientTimer = 3.6;
    const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
    const chord = chords[this.chordStep++ % chords.length];
    for (const f of chord) this.tone(f, 3.8, 'sine', 0.028);
    const night = timeOfDay > 0.84 || timeOfDay < 0.2;
    if (night) {
      for (let i = 0; i < 5; i++) this.tone(4200 + Math.random() * 600, 0.05, 'sine', 0.012, null, i * 0.14);
    } else if (Math.random() < 0.75) {
      const base = 2100 + Math.random() * 900;
      this.tone(base, 0.12, 'sine', 0.03, base * 1.3);
      this.tone(base * 1.12, 0.1, 'sine', 0.025, base * 0.9, 0.16);
    }
  }
}

export const audio = new ValeAudio();
