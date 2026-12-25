import type { SfxKind } from '../game/engine';

class SwarmAudio {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  public enabled = true;
  public musicEnabled = true;

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  public unlock() {
    this.getCtx();
    if (this.musicEnabled) this.startMusic();
  }

  public setMusicEnabled(on: boolean) {
    this.musicEnabled = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  private startMusic() {
    if (this.bgmTimer !== null || typeof window === 'undefined') return;
    const melody = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23, 440.0, 587.33, 440.0, 349.23];
    const bass = [130.81, 130.81, 146.83, 146.83];
    this.bgmTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      const note = melody[this.bgmStep % melody.length];
      this.musicTone(ctx, t, note, 0.34, 'triangle', 0.018);
      if (this.bgmStep % 3 === 0) {
        this.musicTone(ctx, t, bass[Math.floor(this.bgmStep / 3) % bass.length], 0.78, 'sine', 0.022);
      }
      this.bgmStep++;
    }, 360);
  }

  private stopMusic() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private musicTone(ctx: AudioContext, t: number, freq: number, dur: number, type: OscillatorType, vol: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.05, delay = 0) {
    if (!this.enabled) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  public play(kind: SfxKind) {
    switch (kind) {
      case 'arrow': this.tone(620, 260, 0.06, 'triangle', 0.025); break;
      case 'hit': this.tone(170, 75, 0.1, 'sawtooth', 0.05); break;
      case 'zap': this.tone(920, 320, 0.11, 'square', 0.03); break;
      case 'fire': this.tone(240, 110, 0.14, 'sawtooth', 0.03); break;
      case 'boom': this.tone(130, 38, 0.25, 'sawtooth', 0.09); break;
      case 'croak': this.tone(220, 130, 0.12, 'square', 0.045); this.tone(160, 240, 0.1, 'square', 0.04, 0.08); break;
      case 'burrow': this.tone(120, 58, 0.18, 'triangle', 0.06); break;
      case 'frost': this.tone(1200, 780, 0.12, 'sine', 0.035); break;
      case 'heal': this.tone(520, 780, 0.15, 'triangle', 0.04); break;
      case 'gem': this.tone(880, 1170, 0.07, 'sine', 0.035); break;
      case 'levelup':
        [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.tone(n, n, 0.18, 'triangle', 0.07, i * 0.05));
        break;
      case 'evolve':
        [440, 554.37, 659.25, 880, 1108.7].forEach((n, i) => this.tone(n, n * 1.02, 0.22, 'triangle', 0.07, i * 0.055));
        break;
      case 'boss':
        this.tone(110, 82, 0.45, 'sawtooth', 0.08);
        this.tone(165, 110, 0.5, 'triangle', 0.06, 0.12);
        break;
      case 'victory':
        [392, 493.88, 587.33, 783.99].forEach((n, i) => this.tone(n, n, 0.28, 'triangle', 0.08, i * 0.09));
        break;
      case 'defeat':
        [329.6, 293.6, 246.9, 196].forEach((n, i) => this.tone(n, n * 0.94, 0.3, 'triangle', 0.07, i * 0.1));
        break;
    }
  }
}

export const sfx = new SwarmAudio();
