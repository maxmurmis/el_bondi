/*
 * Procedural cumbia with Web Audio: no audio files needed.
 *
 *   ~96 BPM, 16 steps per bar, 8-bar loop in A minor (Am · G · F · E7, twice, second time with melody variation)
 *   güira   ─ noise bursts on the "chi-chi-ki" pattern, accent on each beat
 *   bombo   ─ beats 1 and 3          tumba ─ beats 2 and 4 (conga-like pitch drop)
 *   bajo    ─ root on 1, fifth on the "and" of 2, root on 3, fifth on the "and" of 4
 *   teclado ─ offbeat chord stabs (the cumbia "chucu")
 *   acordeón─ lead melody, sawtooth with vibrato
 *
 * A scheduler looks 120 ms ahead and queues notes on the AudioContext clock.
 */

const BPM = 96;
const STEP = 60 / BPM / 4;
const LOOKAHEAD = 0.12;

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// Chord per bar as MIDI notes: root for the bass, three notes for the stabs.
const BARS: Array<{ bass: number; fifth: number; chord: number[] }> = [
  { bass: 45, fifth: 52, chord: [57, 60, 64] }, // Am
  { bass: 43, fifth: 50, chord: [55, 59, 62] }, // G
  { bass: 41, fifth: 48, chord: [53, 57, 60] }, // F
  { bass: 40, fifth: 47, chord: [56, 59, 62] }, // E7 (G# B D)
];

// Melody: 8 bars × 16 steps, MIDI note or 0 for silence. Notes hold until the next one.
const MELODY: number[][] = [
  [76, 0, 0, 74, 72, 0, 74, 0, 76, 0, 0, 0, 72, 0, 69, 0],
  [74, 0, 0, 72, 71, 0, 72, 0, 74, 0, 0, 0, 71, 0, 67, 0],
  [72, 0, 0, 71, 69, 0, 71, 0, 72, 0, 74, 0, 76, 0, 77, 0],
  [76, 0, 0, 0, 74, 0, 0, 0, 71, 0, 0, 0, 68, 0, 71, 0],
  [76, 0, 77, 76, 74, 0, 72, 0, 74, 0, 76, 0, 72, 0, 69, 0],
  [74, 0, 76, 74, 72, 0, 71, 0, 72, 0, 74, 0, 71, 0, 67, 0],
  [72, 0, 74, 72, 71, 0, 69, 0, 71, 0, 72, 0, 74, 0, 76, 0],
  [74, 0, 72, 0, 71, 0, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0],
];

const GUIRA = [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1];

export class CumbiaPlayer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private volume = 0.7;
  private enabled = true;

  /** Create the audio context. Browsers only allow this after a user gesture. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyGain();
      const len = this.ctx.sampleRate * 0.2;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    void this.ctx.resume();
    if (this.enabled) this.play();
  }

  setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v));
    this.applyGain();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on && this.ctx) this.play();
    if (!on) this.stop();
  }

  private applyGain() {
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume * 0.5, this.ctx.currentTime, 0.05);
  }

  private play() {
    if (!this.ctx || this.timer !== null) return;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.step = 0;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  private stop() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % (16 * MELODY.length);
    }
  }

  private playStep(step: number, t: number) {
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const harmony = BARS[bar % BARS.length];
    if (GUIRA[s]) this.guira(t, s % 4 === 0 ? 0.35 : 0.18);
    if (s === 0 || s === 8) this.drum(t, 110, 45, 0.9, 0.25);
    if (s === 4 || s === 12) this.drum(t, 220, 160, 0.5, 0.15);
    if (s === 0 || s === 8) this.tone(t, midi(harmony.bass), STEP * 3, 'triangle', 0.55);
    if (s === 6 || s === 14) this.tone(t, midi(harmony.fifth), STEP * 2, 'triangle', 0.45);
    if (s % 4 === 2) for (const n of harmony.chord) this.tone(t, midi(n), STEP * 0.9, 'square', 0.05, 1800);
    const note = MELODY[bar][s];
    if (note) {
      let len = 1;
      while (s + len < 16 && !MELODY[bar][s + len]) len++;
      this.tone(t, midi(note), STEP * len * 0.95, 'sawtooth', 0.09, 2400, true);
    }
  }

  private out(gain: number, t: number, dur: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master!);
    return g;
  }

  private guira(t: number, gain: number) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    const hp = this.ctx!.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6500;
    src.connect(hp).connect(this.out(gain, t, 0.06));
    src.start(t);
    src.stop(t + 0.07);
  }

  private drum(t: number, from: number, to: number, gain: number, dur: number) {
    const o = this.ctx!.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.connect(this.out(gain, t, dur));
    o.start(t);
    o.stop(t + dur);
  }

  private tone(t: number, freq: number, dur: number, type: OscillatorType, gain: number, lowpass?: number, vibrato = false) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.value = freq * 0.006;
      lfo.connect(depth).connect(o.frequency);
      lfo.start(t);
      lfo.stop(t + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.setValueAtTime(gain, t + Math.max(0.011, dur - 0.04));
    g.gain.linearRampToValueAtTime(0, t + dur);
    let node: AudioNode = o;
    if (lowpass) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = lowpass;
      node = o.connect(lp);
    }
    node.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}

/** One player for the whole game, so music keeps going across scenes. */
export const music = new CumbiaPlayer();
