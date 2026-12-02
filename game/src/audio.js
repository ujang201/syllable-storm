// audio.js — all sounds are synthesized with WebAudio (oscillator blips), so
// the game needs no audio files and makes no network request. Sounds only
// start after the player's first gesture, as browsers require.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  tone(freq, dur, type = "sine", gain = 0.12, when = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // A soft plip when a syllable lands in the basket.
  catch() {
    this.ensure();
    this.tone(660, 0.09, "triangle", 0.1);
    this.tone(990, 0.07, "sine", 0.06, 0.05);
  }

  // A rising chime when a word scores.
  valid() {
    this.ensure();
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, "sine", 0.11, i * 0.07));
  }

  // A low buzz when the tray fizzles (not a word).
  fizzle() {
    this.ensure();
    this.tone(160, 0.28, "sawtooth", 0.08);
    this.tone(110, 0.3, "sawtooth", 0.06, 0.08);
  }

  // A dull thud when a tile hits the ground.
  miss() {
    this.ensure();
    this.tone(90, 0.2, "sine", 0.14);
  }

  // A little fanfare at the end of a round.
  roundEnd() {
    this.ensure();
    [392, 523, 659].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.1, i * 0.1));
  }

  click() {
    this.ensure();
    this.tone(440, 0.05, "sine", 0.06);
  }
}
