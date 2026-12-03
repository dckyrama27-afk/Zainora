class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    slideTo?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playHoe() {
    this.playTone(170, 0.08, 'triangle', 0.08, 95);
  }

  playSeed() {
    this.playTone(440, 0.06, 'sine', 0.05, 620);
  }

  playWater() {
    this.playTone(520, 0.09, 'sine', 0.05, 320);
    this.playTone(620, 0.08, 'sine', 0.04, 410, 0.05);
  }

  playBow() {
    this.playTone(320, 0.1, 'triangle', 0.06, 150);
  }

  playHit() {
    this.playTone(140, 0.1, 'sawtooth', 0.07, 65);
  }

  playHammer() {
    this.playTone(260, 0.07, 'square', 0.05, 180);
    this.playTone(520, 0.05, 'triangle', 0.04, 420, 0.02);
  }

  playFishCast() {
    this.playTone(360, 0.12, 'sine', 0.05, 190);
  }

  playFishBite() {
    this.playTone(880, 0.08, 'square', 0.06);
    this.playTone(1174, 0.1, 'square', 0.06, undefined, 0.09);
  }

  playFishCatch() {
    this.playTone(523, 0.09, 'triangle', 0.07);
    this.playTone(659, 0.09, 'triangle', 0.07, undefined, 0.08);
    this.playTone(784, 0.15, 'triangle', 0.08, undefined, 0.16);
  }

  playCoin() {
    this.playTone(987, 0.07, 'square', 0.045);
    this.playTone(1318, 0.14, 'square', 0.045, undefined, 0.065);
  }

  playRepairComplete() {
    this.playTone(392, 0.1, 'triangle', 0.07);
    this.playTone(493, 0.1, 'triangle', 0.07, undefined, 0.09);
    this.playTone(587, 0.1, 'triangle', 0.07, undefined, 0.18);
    this.playTone(784, 0.24, 'triangle', 0.08, undefined, 0.27);
  }

  playQuestClaim() {
    this.playTone(523, 0.08, 'square', 0.045);
    this.playTone(659, 0.08, 'square', 0.045, undefined, 0.08);
    this.playTone(784, 0.08, 'square', 0.045, undefined, 0.16);
    this.playTone(1046, 0.22, 'square', 0.05, undefined, 0.24);
  }
}

export const sound = new SoundEngine();
