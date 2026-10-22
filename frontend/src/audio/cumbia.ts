import { SONGS } from './songs';

/*
 * Procedural cumbia with Web Audio: no audio files needed.
 *
 *   The songs live in songs.ts: tempo, a 4-chord loop and an 8-bar melody each. One song loops
 *   until next() moves to the following one.
 *   güira   ─ noise bursts on the "chi-chi-ki" pattern, accent on each beat
 *   bombo   ─ beats 1 and 3          tumba ─ beats 2 and 4 (conga-like pitch drop)
 *   bajo    ─ root on 1, fifth on the "and" of 2, root on 3, fifth on the "and" of 4
 *   teclado ─ offbeat chord stabs (the cumbia "chucu")
 *   lead    ─ acordeón (sawtooth with vibrato) or chip (plain square), per song
 *
 * A scheduler looks 120 ms ahead and queues notes on the AudioContext clock.
 */

const LOOKAHEAD = 0.12;

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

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
  private songIndex = 0;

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

  /** Name of the song playing (or that will play when music is turned on). */
  get songName() {
    return SONGS[this.songIndex].name;
  }

  /** Jump to the next song in the playlist, from its first bar. */
  next() {
    this.songIndex = (this.songIndex + 1) % SONGS.length;
    this.step = 0;
    if (this.ctx && this.timer !== null) this.nextTime = this.ctx.currentTime + 0.05;
    return this.songName;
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
    const song = SONGS[this.songIndex];
    const step = 60 / song.bpm / 4;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      this.playStep(this.step, this.nextTime, step);
      this.nextTime += step;
      this.step = (this.step + 1) % (16 * song.melody.length);
    }
  }

  private playStep(step: number, t: number, stepLen: number) {
    const song = SONGS[this.songIndex];
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const harmony = song.bars[bar % song.bars.length];
    if (GUIRA[s]) this.guira(t, s % 4 === 0 ? 0.35 : 0.18);
    if (s === 0 || s === 8) this.drum(t, 110, 45, 0.9, 0.25);
    if (s === 4 || s === 12) this.drum(t, 220, 160, 0.5, 0.15);
    if (s === 0 || s === 8) this.tone(t, midi(harmony.bass), stepLen * 3, 'triangle', 0.55);
    if (s === 6 || s === 14) this.tone(t, midi(harmony.fifth), stepLen * 2, 'triangle', 0.45);
    if (s % 4 === 2) for (const n of harmony.chord) this.tone(t, midi(n), stepLen * 0.9, 'square', 0.05, 1800);
    const note = song.melody[bar][s];
    if (note) {
      let len = 1;
      while (s + len < 16 && !song.melody[bar][s + len]) len++;
      if (song.lead === 'acordeon') this.tone(t, midi(note), stepLen * len * 0.95, 'sawtooth', 0.09, 2400, true);
      else this.tone(t, midi(note), stepLen * len * 0.85, 'square', 0.06, 3200);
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
