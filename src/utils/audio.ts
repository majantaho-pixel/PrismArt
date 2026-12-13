import { Haptics, ImpactStyle } from '@capacitor/haptics';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private effectsVolume = 0.75;
  private vibrationEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public configure(opts: { soundEnabled: boolean; effectsVolume?: number; vibrationEnabled: boolean }) {
    this.soundEnabled = opts.soundEnabled;
    if (typeof opts.effectsVolume === 'number') {
      this.effectsVolume = Math.max(0, Math.min(1, opts.effectsVolume));
    }
    this.vibrationEnabled = opts.vibrationEnabled;
  }

  private scaledGain(base: number): number {
    return Math.max(0.001, base * this.effectsVolume);
  }

  public playClick() {
    if (!this.soundEnabled || this.effectsVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
    gain.gain.setValueAtTime(this.scaledGain(0.08), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playFill(colorNumber = 1) {
    if (this.vibrationEnabled) {
      this.triggerHaptic('light');
    }
    if (!this.soundEnabled || this.effectsVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
    const freq = notes[(Math.max(1, colorNumber) - 1) % notes.length];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.09);
    gain.gain.setValueAtTime(this.scaledGain(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playWrongTap() {
    if (this.vibrationEnabled) {
      this.triggerHaptic('medium');
    }
    if (!this.soundEnabled || this.effectsVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.linearRampToValueAtTime(190, now + 0.12);
    gain.gain.setValueAtTime(this.scaledGain(0.08), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playHint() {
    if (!this.soundEnabled || this.effectsVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(this.scaledGain(0.09), now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.2);
    });
  }

  public playComplete() {
    if (this.vibrationEnabled) {
      this.triggerHaptic('heavy');
    }
    if (!this.soundEnabled || this.effectsVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(this.scaledGain(0.14), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  private async triggerHaptic(level: 'light' | 'medium' | 'heavy') {
    try {
      const style =
        level === 'heavy'
          ? ImpactStyle.Heavy
          : level === 'medium'
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
      await Haptics.impact({ style });
    } catch {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(level === 'heavy' ? 40 : level === 'medium' ? 20 : 10);
      }
    }
  }
}

export const soundEngine = new SoundEngine();
