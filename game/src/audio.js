// NOVA STRIKE '86 — WebAudio synth blips. No audio files, no network: every
// sound is an oscillator burst shaped like a 1986 cabinet speaker.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only let audio start after a gesture, so the context is born
  // lazily on the first key press or click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
  }

  tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  shoot() { this.tone(920, 240, 0.09, 'square', 0.05); }
  boom() { this.noise(0.28, 0.22); this.tone(160, 40, 0.3, 'triangle', 0.18); }
  bigBoom() { this.noise(0.6, 0.3); this.tone(110, 28, 0.65, 'triangle', 0.24); }
  hurt() { this.tone(300, 60, 0.4, 'sawtooth', 0.2); this.noise(0.35, 0.2); }
  pickup() { this.tone(660, 660, 0.07, 'square', 0.09); this.tone(990, 990, 0.09, 'square', 0.09, 0.07); }
  coin() { this.tone(988, 988, 0.08, 'square', 0.1); this.tone(1319, 1319, 0.22, 'square', 0.1, 0.08); }
  stageClear() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.13, 'square', 0.1, i * 0.11));
  }
  bomb() { this.tone(70, 24, 0.7, 'sine', 0.4); this.noise(0.7, 0.25); }
}
