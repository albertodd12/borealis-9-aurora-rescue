// Procedural WebAudio: turbine whine, wind rush, stall/terrain alerts,
// gate chimes and the touchdown thump. Starts on first user gesture.
export class FlightAudio {
  constructor() { this.ctx = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.turbine = this.ctx.createOscillator(); this.turbine.type = 'sawtooth';
    this.turbineFilter = this.ctx.createBiquadFilter();
    this.turbineFilter.type = 'bandpass'; this.turbineFilter.frequency.value = 900; this.turbineFilter.Q.value = 6;
    this.turbineGain = this.ctx.createGain(); this.turbineGain.gain.value = 0.0;
    this.turbine.connect(this.turbineFilter).connect(this.turbineGain).connect(this.master);
    this.turbine.start();
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.wind = this.ctx.createBufferSource(); this.wind.buffer = buf; this.wind.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass'; this.windFilter.frequency.value = 500;
    this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0;
    this.wind.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.wind.start();
  }
  update(p) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.turbine.frequency.setTargetAtTime(240 + p.throttle * 620, t, 0.1);
    this.turbineGain.gain.setTargetAtTime(0.015 + p.throttle * 0.05, t, 0.1);
    this.windFilter.frequency.setTargetAtTime(300 + p.speed * 4.5, t, 0.15);
    this.windGain.gain.setTargetAtTime(Math.min(0.16, p.speed / 1400), t, 0.15);
  }
  tone(freq, dur = 0.18, type = 'sine', gain = 0.16, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  chime() { this.tone(880, 0.16); this.tone(1318, 0.24, 'sine', 0.14, 0.1); }
  alert() { this.tone(196, 0.22, 'square', 0.07); }
  thump() { this.tone(58, 0.4, 'sine', 0.4); this.tone(392, 0.3, 'triangle', 0.12, 0.12); }
}
