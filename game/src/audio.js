// Procedural Web Audio API synthesizer for Gobble Dash (zero external audio files).
// Produces turkey gobbles, metallic knife shings, oven roars, pickups, alerts, and folk chase music.

export function createAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = 0;
  let beatStep = 0;

  // D Dorian / autumn folk bass & pluck pattern (Hz)
  const BASS_NOTES = [146.83, 146.83, 174.61, 196.0, 146.83, 220.0, 196.0, 174.61];
  const LEAD_NOTES = [587.33, 659.25, 698.46, 587.33, 880.0, 783.99, 698.46, 659.25];

  function ensureContext() {
    if (!AudioCtx || muted) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.34;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx.state === 'running' ? ctx : null;
  }

  function unlock() {
    if (!AudioCtx) return;
    if (!ctx) {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.34;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.34, ctx.currentTime, 0.02);
    }
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    setMuted(!muted);
    if (!muted) unlock();
    return muted;
  }

  function tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
    const audio = ensureContext();
    if (!audio || !master) return;
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, filterFreq, gainPeak, delay = 0) {
    const audio = ensureContext();
    if (!audio || !master) return;
    const length = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.6;
    const gain = audio.createGain();
    const t0 = audio.currentTime + delay;
    gain.gain.setValueAtTime(gainPeak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function playJump() {
    tone('triangle', 260, 560, 0.14, 0.22);
    noiseBurst(0.09, 950, 0.1);
  }

  function playDash() {
    // Turkey gobble trill + feather whoosh
    tone('sawtooth', 420, 620, 0.07, 0.14, 0);
    tone('sawtooth', 540, 390, 0.07, 0.14, 0.06);
    tone('sawtooth', 480, 660, 0.08, 0.12, 0.12);
    noiseBurst(0.18, 1300, 0.16, 0);
  }

  function playPickup(kind) {
    if (kind === 'feather') {
      tone('sine', 587, 880, 0.12, 0.22, 0);
      tone('sine', 880, 1174, 0.18, 0.2, 0.08);
    } else if (kind === 'cranberry') {
      tone('triangle', 660, 990, 0.11, 0.2, 0);
      tone('sine', 990, 1320, 0.12, 0.15, 0.06);
    } else {
      tone('triangle', 520, 780, 0.1, 0.18, 0);
    }
  }

  function playHide() {
    noiseBurst(0.12, 650, 0.12);
  }

  function playSpotted() {
    tone('square', 680, 880, 0.09, 0.14, 0);
    tone('square', 880, 1020, 0.14, 0.14, 0.09);
  }

  function playKnifeThrow() {
    tone('sine', 1650, 720, 0.12, 0.12);
    noiseBurst(0.11, 2800, 0.11);
  }

  function playOvenFlare() {
    tone('sawtooth', 140, 75, 0.26, 0.16);
    noiseBurst(0.28, 420, 0.18);
  }

  function playBounce() {
    tone('sine', 220, 720, 0.19, 0.22);
  }

  function playCloseCall() {
    tone('sine', 1046, 1568, 0.1, 0.14);
  }

  function playHit() {
    tone('sawtooth', 320, 130, 0.24, 0.24, 0);
    noiseBurst(0.2, 520, 0.2, 0);
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => tone('triangle', n, n * 1.02, 0.22, 0.22, idx * 0.11));
  }

  function playLose() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => tone('sawtooth', n, n * 0.92, 0.22, 0.16, idx * 0.14));
  }

  function updateMusic(dt, playing, stageIndex) {
    if (!playing || muted) {
      musicTimer = 0;
      return;
    }
    const stepDuration = Math.max(0.145, 0.22 - stageIndex * 0.025);
    musicTimer += dt;
    while (musicTimer >= stepDuration) {
      musicTimer -= stepDuration;
      const idx = beatStep % BASS_NOTES.length;
      tone('triangle', BASS_NOTES[idx], BASS_NOTES[idx] * 0.98, stepDuration * 0.72, 0.085);
      if (beatStep % 2 === 1) {
        const lead = LEAD_NOTES[(beatStep + stageIndex) % LEAD_NOTES.length];
        tone('sine', lead, lead, stepDuration * 0.5, 0.045);
      }
      beatStep += 1;
    }
  }

  return {
    unlock,
    setMuted,
    isMuted,
    toggleMute,
    playJump,
    playDash,
    playPickup,
    playHide,
    playSpotted,
    playKnifeThrow,
    playOvenFlare,
    playBounce,
    playCloseCall,
    playHit,
    playWin,
    playLose,
    updateMusic,
  };
}
