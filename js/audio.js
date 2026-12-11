/**
 * EXTREME RACING 3D - Procedural Web Audio Sound Engine
 * Generates realistic dynamic engine RPM, nitro boost roar, tire screech,
 * coin chimes, near-miss whoosh, and collision impacts without external audio files.
 */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;

    this.nitroGain = null;
    this.nitroFilter = null;

    this.driftGain = null;
    this.driftFilter = null;

    this.muted = false;
    this.initialized = false;
    this.engineRunning = false;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(this.ctx.destination);

    // 1. Engine Synth (dual oscillators through dynamic lowpass filter)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;
    this.engineFilter.Q.value = 2.5;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 55;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 110;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start();
    this.engineOsc2.start();

    // Shared white noise buffer for nitro & tire screech
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 2. Nitro Whoosh Loop
    const nitroSource = this.ctx.createBufferSource();
    nitroSource.buffer = noiseBuffer;
    nitroSource.loop = true;

    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 520;
    this.nitroFilter.Q.value = 1.2;

    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0;

    nitroSource.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.masterGain);
    nitroSource.start();

    // 3. Tire Drift Screech Loop
    const driftSource = this.ctx.createBufferSource();
    driftSource.buffer = noiseBuffer;
    driftSource.loop = true;

    this.driftFilter = this.ctx.createBiquadFilter();
    this.driftFilter.type = 'bandpass';
    this.driftFilter.frequency.value = 1450;
    this.driftFilter.Q.value = 6.5;

    this.driftGain = this.ctx.createGain();
    this.driftGain.gain.value = 0;

    driftSource.connect(this.driftFilter);
    this.driftFilter.connect(this.driftGain);
    this.driftGain.connect(this.masterGain);
    driftSource.start();

    this.initialized = true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.45, this.ctx.currentTime, 0.04);
    }
  }

  startEngine() {
    this.init();
    this.engineRunning = true;
  }

  stopEngine() {
    this.engineRunning = false;
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    this.nitroGain.gain.setTargetAtTime(0, now, 0.06);
    this.driftGain.gain.setTargetAtTime(0, now, 0.06);
  }

  updateTelemetry(speedRatio, isNitro, driftIntensity, isPaused) {
    if (!this.initialized || !this.engineRunning) return;
    const now = this.ctx.currentTime;

    if (isPaused) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.06);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.06);
      this.driftGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    // Simulate 6-speed gear shifts in pitch curve
    const clamped = Math.max(0, Math.min(1.25, speedRatio));
    const gearProgress = (clamped * 4.8) % 1.0;
    const baseFreq = 46 + clamped * 92 + gearProgress * 32 + (isNitro ? 34 : 0);

    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(
      170 + clamped * 680 + (isNitro ? 420 : 0),
      now,
      0.06
    );
    this.engineGain.gain.setTargetAtTime(0.11 + clamped * 0.09, now, 0.05);

    // Nitro turbine roar
    this.nitroGain.gain.setTargetAtTime(isNitro ? 0.22 : 0, now, 0.07);
    this.nitroFilter.frequency.setTargetAtTime(isNitro ? 650 + clamped * 500 : 400, now, 0.08);

    // Tire drift squeal
    const squeal = Math.max(0, Math.min(1, driftIntensity));
    this.driftGain.gain.setTargetAtTime(squeal * 0.14, now, 0.04);
    this.driftFilter.frequency.setTargetAtTime(1250 + squeal * 520, now, 0.05);
  }

  playCoin() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1560, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playNearMiss() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playCollision(severity = 1) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    // Low impact punch
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    gain.gain.setValueAtTime(0.4 * Math.min(1.2, severity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  playClick() {
    this.init();
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.05);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }
}
