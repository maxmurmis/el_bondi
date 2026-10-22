/** Short procedural arcade effects; no recordings or external speech services. */
export class BossAudio {
  private ctx: AudioContext | null = null;
  private sources = new Set<OscillatorNode>();
  private volume = 0;

  unlock() {
    const Ctx = window.AudioContext;
    if (!Ctx) return;
    this.ctx ??= new Ctx();
    void this.ctx.resume();
  }

  setVolume(volume: number) { this.volume = volume; if (volume <= 0) this.stop(); }

  private tone(freq: number, delay: number, duration: number, gain: number, end = freq, voice = false) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.volume <= 0) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = voice ? 'sawtooth' : 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gain * this.volume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    if (voice) {
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2;
      o.connect(f).connect(g);
    } else o.connect(g);
    g.connect(c.destination); o.start(t); o.stop(t + duration + 0.02);
    this.sources.add(o);
    o.onended = () => { this.sources.delete(o); o.disconnect(); g.disconnect(); };
  }

  play(kind: 'laugh' | 'chant' | 'drum' | 'stone' | 'shot' | 'victory') {
    if (kind === 'drum') { this.tone(135, 0, 0.45, 0.4, 38); this.tone(310, 0, 0.09, 0.12, 80); }
    if (kind === 'stone') this.tone(120, 0, 0.17, 0.17, 35);
    if (kind === 'shot') this.tone(640, 0, 0.05, 0.045, 300);
    if (kind === 'laugh') for (let i = 0; i < 4; i++) this.tone(150 - i * 9, i * 0.18, 0.14, 0.12, 95, true);
    if (kind === 'chant') [130, 130, 155, 146, 130, 110].forEach((n, i) => {
      this.tone(n, i * 0.24, 0.21, 0.1, n, true); this.tone(n * 1.012, i * 0.24, 0.21, 0.07, n * 1.012, true);
    });
    if (kind === 'victory') [330, 440, 550, 660].forEach((n, i) => this.tone(n, i * 0.16, 0.3, 0.10));
  }

  stop() {
    for (const o of this.sources) { try { o.stop(); } catch { /* already ended */ } }
    this.sources.clear();
  }

  destroy() { this.stop(); if (this.ctx) void this.ctx.close(); this.ctx = null; }
}
