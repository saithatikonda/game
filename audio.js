/**
 * Pure Web Audio API Magical Sound Engine
 * Synthesizes celesta/harp chimes, subtle twilight ambience, bouquet swirl arpeggios,
 * soft jump flutters, playful dodge plucks, and celebratory harmonic swells.
 * Zero external audio files required.
 */
class MagicalAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.reverbInput = null;
    this.muted = false;
    this.ambientTimer = null;
    this.ambientStep = 0;
    this.unlocked = false;

    // Dreamy Lydian-inspired frequencies (D4 -> A6) for harp/celesta chimes
    this.chimeScale = [
      587.33, // D5
      659.25, // E5
      739.99, // F#5
      830.61, // G#5 (Lydian sparkle!)
      880.00, // A5
      987.77, // B5
      1108.73, // C#6
      1174.66, // D6
      1318.51, // E6
      1479.98, // F#6
    ];

    // Gentle recurring waltz/nocturne arpeggio pattern (Dmaj9 -> Bm7 -> Gmaj7#11 -> A6sus4)
    this.ambientPattern = [
      [293.66, 440.0, 554.37, 659.25], // Dmaj9
      [246.94, 369.99, 440.0, 587.33], // Bm7
      [196.0, 293.66, 369.99, 493.88], // Gmaj7
      [220.0, 329.63, 440.0, 554.37], // Aadd9
    ];
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0.0 : 0.72;
      this.master.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.24;
      this.musicBus.connect(this.master);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.75;
      this.sfxBus.connect(this.master);

      // Build lightweight algorithmic shimmer-delay reverb bus
      this.reverbInput = this.ctx.createGain();
      this.reverbInput.gain.value = 0.42;

      const delayA = this.ctx.createDelay(1.0);
      delayA.delayTime.value = 0.27;
      const delayB = this.ctx.createDelay(1.0);
      delayB.delayTime.value = 0.41;

      const fbA = this.ctx.createGain();
      fbA.gain.value = 0.36;
      const fbB = this.ctx.createGain();
      fbB.gain.value = 0.3;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2800;

      this.reverbInput.connect(lp);
      lp.connect(delayA);
      lp.connect(delayB);
      delayA.connect(fbA);
      fbA.connect(delayB);
      delayB.connect(fbB);
      fbB.connect(delayA);
      delayA.connect(this.master);
      delayB.connect(this.master);

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      this.unlocked = true;
      this.startAmbience();
    } catch (_) {
      // Fail gracefully if Web Audio is unavailable
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(this.muted ? 0.0 : 0.72, now, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  startAmbience() {
    if (this.ambientTimer || !this.ctx) return;

    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const chordIdx = Math.floor(this.ambientStep / 4) % this.ambientPattern.length;
      const noteIdx = this.ambientStep % 4;
      const chord = this.ambientPattern[chordIdx];
      const freq = chord[noteIdx];

      // Play gentle plucked harp/celesta note
      this._playCelesta(freq, 0.14, 2.4, this.musicBus, 0.55);

      // Soft high bell glint on downbeat
      if (noteIdx === 0) {
        this._playCelesta(chord[3] * 2, 0.045, 3.0, this.musicBus, 0.8);
      }

      this.ambientStep++;
    };

    tick();
    this.ambientTimer = window.setInterval(tick, 920);
  }

  _playCelesta(freq, peakGain, duration, dest, reverbMix = 0.5, whenOffset = 0) {
    if (!this.ctx || !dest) return;
    const t = this.ctx.currentTime + whenOffset;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc3.type = 'sine';

    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2.0, t);
    osc3.frequency.setValueAtTime(freq * 3.004, t);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    g1.gain.value = 1.0;
    g2.gain.value = 0.22;
    g3.gain.value = 0.06;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peakGain, t + 0.015);
    env.gain.exponentialRampToValueAtTime(peakGain * 0.35, t + duration * 0.24);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freq * 5.2, 6500), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 700), t + duration);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    filter.connect(env);
    env.connect(dest);

    if (this.reverbInput && reverbMix > 0) {
      const send = this.ctx.createGain();
      send.gain.value = reverbMix;
      env.connect(send);
      send.connect(this.reverbInput);
    }

    const stopAt = t + duration + 0.05;
    osc1.start(t);
    osc2.start(t);
    osc3.start(t);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  _playSoftSparkle(peakGain = 0.035, dur = 0.38, freqCenter = 4200, whenOffset = 0) {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime + whenOffset;
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.8);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freqCenter, t);
    bp.frequency.exponentialRampToValueAtTime(freqCenter * 1.7, t + dur);
    bp.Q.value = 3.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.sfxBus);
    if (this.reverbInput) gain.connect(this.reverbInput);
    src.start(t);
  }

  playFlowerCollect(index = 0) {
    if (!this.ctx || this.muted) return;
    const base = this.chimeScale[index % this.chimeScale.length];
    const fifth = base * 1.498;
    const oct = base * 2.0;

    this._playCelesta(base, 0.22, 1.7, this.sfxBus, 0.65, 0);
    this._playCelesta(fifth, 0.12, 1.4, this.sfxBus, 0.6, 0.06);
    this._playCelesta(oct, 0.08, 1.6, this.sfxBus, 0.72, 0.12);
    this._playSoftSparkle(0.04, 0.42, 4600, 0.02);
  }

  playJump() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(490, t + 0.16);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);

    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.24);
    this._playCelesta(987.77, 0.035, 0.55, this.sfxBus, 0.4, 0.02);
  }

  playVineRustle() {
    if (!this.ctx || this.muted) return;
    this._playSoftSparkle(0.028, 0.28, 2200, 0);
    this._playCelesta(739.99, 0.035, 0.7, this.sfxBus, 0.4, 0.02);
  }

  playStartChime() {
    if (!this.ctx || this.muted) return;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((f, idx) => {
      this._playCelesta(f, 0.12, 2.2, this.sfxBus, 0.65, idx * 0.075);
    });
    this._playSoftSparkle(0.04, 0.7, 3800, 0.1);
  }

  playBouquetMagic() {
    if (!this.ctx || this.muted) return;
    const swirl = [440, 493.88, 554.37, 587.33, 659.25, 739.99, 830.61, 880, 1108.73, 1174.66, 1318.51, 1479.98];
    swirl.forEach((f, idx) => {
      this._playCelesta(f, 0.095 + idx * 0.005, 1.85, this.sfxBus, 0.78, idx * 0.11);
    });
    this._playSoftSparkle(0.05, 1.2, 4200, 0.3);
    this._playSoftSparkle(0.04, 1.0, 5600, 1.2);
  }

  playProposalReveal() {
    if (!this.ctx || this.muted) return;
    const chord = [293.66, 440.0, 554.37, 659.25, 739.99, 1108.73];
    chord.forEach((f, idx) => {
      this._playCelesta(f, 0.11, 3.6, this.sfxBus, 0.85, idx * 0.09);
    });
    this._playSoftSparkle(0.035, 0.9, 5000, 0.25);
  }

  playPlayfulDodge() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.18);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  playCelebration() {
    if (!this.ctx || this.muted) return;
    const progression = [
      { delay: 0.0, notes: [293.66, 440.0, 587.33, 739.99, 880.0, 1174.66] }, // D major shimmer
      { delay: 0.95, notes: [246.94, 369.99, 493.88, 739.99, 987.77, 1479.98] }, // Bm soar
      { delay: 1.9, notes: [196.0, 293.66, 493.88, 587.33, 880.0, 1174.66] }, // Gmaj9
      { delay: 2.85, notes: [293.66, 369.99, 440.0, 554.37, 659.25, 880.0, 1174.66, 1479.98] }, // Radiant finale
    ];
    progression.forEach((chord) => {
      chord.notes.forEach((f, idx) => {
        this._playCelesta(f, 0.12, 3.2, this.sfxBus, 0.8, chord.delay + idx * 0.055);
      });
    });
    this._playSoftSparkle(0.055, 1.3, 4500, 0.05);
    this._playSoftSparkle(0.045, 1.1, 5600, 1.1);
  }

  playSoftFirework() {
    if (!this.ctx || this.muted) return;
    this._playSoftSparkle(0.025, 0.55, 3400 + Math.random() * 1800, 0);
    const f = 987.77 + Math.random() * 650;
    this._playCelesta(f, 0.032, 0.9, this.sfxBus, 0.65, 0.02);
  }
}

window.magicalAudio = new MagicalAudio();
