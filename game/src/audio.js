// audio.js — synthesized WebAudio sound, no audio files.
// Punch thuds, whooshes, block clinks, KO booms and a small pentatonic
// lantern-loop, all built from oscillators and filtered noise.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = false;
    this.musicStep = 0;
    this.nextNoteTime = 0;
    this.notes = [0, 3, 5, 7, 10, 12, 10, 7, 5, 3, 7, 5, 3, 0, 5, 7];
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur);
  }

  _noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(t0);
  }

  punch(heavy) {
    this._noise(heavy ? 0.16 : 0.09, heavy ? 0.5 : 0.3, heavy ? 900 : 1400);
    this._tone(heavy ? 120 : 180, 0.12, 'sine', 0.5, 50);
  }
  whoosh() { this._noise(0.12, 0.12, 2600); }
  block() { this._tone(720, 0.08, 'square', 0.12, 520); this._noise(0.05, 0.15, 3200); }
  jump() { this._tone(300, 0.12, 'sine', 0.1, 520); }
  ko() {
    this._noise(0.5, 0.6, 500);
    this._tone(90, 0.5, 'sine', 0.6, 32);
    this._tone(440, 0.3, 'triangle', 0.2, 880);
  }
  select() { this._tone(660, 0.07, 'triangle', 0.2, 880); }
  roundStart() { this._tone(523, 0.12, 'triangle', 0.25); setTimeout(() => this._tone(784, 0.2, 'triangle', 0.25), 120); }

  // Call once per frame; schedules the next lantern-loop note when due.
  musicTick() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now < this.nextNoteTime) return;
    const stepDur = 0.24;
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
    const idx = this.notes[this.musicStep % this.notes.length] % scale.length;
    const freq = scale[idx];
    const t0 = Math.max(now, this.nextNoteTime);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.07, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + stepDur * 1.4);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + stepDur * 1.5);
    if (this.musicStep % 4 === 0) {
      const b = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      b.type = 'sine'; b.frequency.value = 130.8;
      bg.gain.setValueAtTime(0.05, t0);
      bg.gain.exponentialRampToValueAtTime(0.001, t0 + stepDur * 3);
      b.connect(bg); bg.connect(this.ctx.destination);
      b.start(t0); b.stop(t0 + stepDur * 3);
    }
    this.musicStep += 1;
    this.nextNoteTime = t0 + stepDur;
  }
}
