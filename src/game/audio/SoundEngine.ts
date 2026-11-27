/**
 * Motor de audio procedimental 100% offline usando Web Audio API.
 * Genera música de menú, música de partida y efectos de sonido sin archivos externos.
 */
class SoundEngineImpl {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicInterval: number | null = null;
  private currentTrack: 'none' | 'menu' | 'race' = 'none';
  private step = 0;

  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolumes(music: number, sfx: number, muted: boolean): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.22, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume * 0.45, now, 0.03);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    target: 'music' | 'sfx',
    gainLevel = 0.3,
    freqEnd?: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain || !this.sfxGain || this.muted) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(target === 'music' ? this.musicGain : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public startMusic(track: 'menu' | 'race'): void {
    if (this.currentTrack === track && this.musicInterval !== null) return;
    this.stopMusic();
    this.currentTrack = track;
    this.step = 0;

    const menuNotes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 392.0];
    const raceNotes = [329.63, 392.0, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0];
    const bassNotes = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 174.61, 196.0];
    const tempoMs = track === 'menu' ? 280 : 185;

    this.musicInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.step % 8;
      const melody = track === 'menu' ? menuNotes[idx] : raceNotes[(idx + (this.step >> 3)) % 8];
      const bass = bassNotes[idx];
      this.playTone(melody, track === 'menu' ? 0.22 : 0.14, track === 'menu' ? 'triangle' : 'square', 'music', 0.18);
      if (idx % 2 === 0) {
        this.playTone(bass, 0.22, 'sine', 'music', 0.26);
      }
      this.step++;
    }, tempoMs);
  }

  public stopMusic(): void {
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.currentTrack = 'none';
  }

  public playJump(): void {
    this.playTone(280, 0.16, 'sine', 'sfx', 0.45, 560);
  }

  public playBounce(): void {
    this.playTone(220, 0.24, 'triangle', 'sfx', 0.5, 780);
  }

  public playSlide(): void {
    this.playTone(340, 0.18, 'sawtooth', 'sfx', 0.22, 160);
  }

  public playHit(): void {
    this.playTone(170, 0.14, 'square', 'sfx', 0.45, 65);
  }

  public playElimination(): void {
    this.playTone(420, 0.35, 'sawtooth', 'sfx', 0.35, 95);
  }

  public playCheckpoint(): void {
    this.playTone(523.25, 0.11, 'triangle', 'sfx', 0.4);
    this.playTone(659.25, 0.16, 'triangle', 'sfx', 0.4, undefined, 0.08);
  }

  public playCountdown(finalGo = false): void {
    this.playTone(finalGo ? 784 : 440, finalGo ? 0.32 : 0.15, 'triangle', 'sfx', 0.5);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.25, 'triangle', 'sfx', 0.45, undefined, i * 0.11);
    });
  }

  public playPurchase(): void {
    this.playTone(587.33, 0.1, 'sine', 'sfx', 0.4);
    this.playTone(880.0, 0.22, 'sine', 'sfx', 0.45, undefined, 0.09);
  }

  public playClick(): void {
    this.playTone(620, 0.05, 'sine', 'sfx', 0.22);
  }
}

export const soundEngine = new SoundEngineImpl();
