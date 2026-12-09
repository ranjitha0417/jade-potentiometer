/**
 * audio.js
 * Pure Web Audio API synthesizer for G1368: Jade Potentiometer.
 * Requires zero external audio assets.
 */

const JadeAudio = (function () {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let volume = 0.65;

  // Continuous motor hum nodes
  let motorOscA = null;
  let motorOscB = null;
  let motorGain = null;
  let motorFilter = null;
  let lastWiperSoundAt = 0;
  let lastShadowWarnAt = 0;
  let lastCrackAt = 0;

  /** Lazily initialize AudioContext on first user interaction. */
  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  /** Play a single tone with smooth envelope. */
  function playTone(freq, duration, type = "sine", gainVal = 0.18, slideTo = null, delay = 0) {
    const audio = ensureContext();
    if (!audio || muted) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Play filtered white noise burst (stone cracks, sparks, impacts). */
  function playNoise(duration, filterFreq = 800, gainVal = 0.2, delay = 0) {
    const audio = ensureContext();
    if (!audio || muted) return;

    const now = audio.currentTime + delay;
    const sampleCount = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.45));
    }

    const src = audio.createBufferSource();
    src.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = audio.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    src.start(now);
  }

  /** Wiper movement tactile jade click, pitched by wiper x in [0, 1]. */
  function playWiperMove(x) {
    const nowMs = performance.now();
    if (nowMs - lastWiperSoundAt < 45) return;
    lastWiperSoundAt = nowMs;
    const freq = 340 + x * 420;
    playTone(freq, 0.045, "triangle", 0.08, freq * 1.12);
  }

  /** Motor activation chord or warning buzz. */
  function playMotorActivate(isBalanced) {
    if (isBalanced) {
      playTone(220, 0.25, "triangle", 0.18, 440);
      playTone(330, 0.3, "sine", 0.14, null, 0.05);
      playTone(554.37, 0.38, "sine", 0.12, null, 0.1);
    } else {
      playTone(145, 0.22, "sawtooth", 0.14, 110);
      playTone(158, 0.24, "square", 0.08, 125, 0.03);
    }
  }

  /** Motor deactivation click. */
  function playMotorDeactivate() {
    playTone(260, 0.15, "triangle", 0.11, 130);
  }

  /**
   * Update continuous motor running hum based on active state and quality:
   * quality: "correct" | "low" | "unstable" | "overheat" | "off"
   */
  function updateMotorRunning(isActive, quality) {
    if (!ctx || muted || !isActive || quality === "off") {
      if (motorGain && ctx) {
        motorGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      }
      return;
    }

    const audio = ensureContext();
    if (!audio) return;

    if (!motorOscA) {
      motorOscA = audio.createOscillator();
      motorOscB = audio.createOscillator();
      motorFilter = audio.createBiquadFilter();
      motorGain = audio.createGain();

      motorFilter.type = "lowpass";
      motorGain.gain.value = 0.0001;

      motorOscA.connect(motorFilter);
      motorOscB.connect(motorFilter);
      motorFilter.connect(motorGain);
      motorGain.connect(masterGain);

      motorOscA.start();
      motorOscB.start();
    }

    const now = audio.currentTime;
    if (quality === "correct") {
      motorOscA.type = "triangle";
      motorOscB.type = "sine";
      motorOscA.frequency.setTargetAtTime(110, now, 0.08);
      motorOscB.frequency.setTargetAtTime(220, now, 0.08);
      motorFilter.frequency.setTargetAtTime(480, now, 0.08);
      motorGain.gain.setTargetAtTime(0.045, now, 0.08);
    } else if (quality === "low") {
      motorOscA.type = "sine";
      motorOscB.type = "sine";
      motorOscA.frequency.setTargetAtTime(68, now, 0.1);
      motorOscB.frequency.setTargetAtTime(102, now, 0.1);
      motorFilter.frequency.setTargetAtTime(240, now, 0.1);
      motorGain.gain.setTargetAtTime(0.032, now, 0.1);
    } else if (quality === "unstable") {
      motorOscA.type = "sawtooth";
      motorOscB.type = "triangle";
      const wobble = 128 + Math.sin(performance.now() * 0.03) * 18;
      motorOscA.frequency.setTargetAtTime(wobble, now, 0.03);
      motorOscB.frequency.setTargetAtTime(173, now, 0.03);
      motorFilter.frequency.setTargetAtTime(720, now, 0.05);
      motorGain.gain.setTargetAtTime(0.052, now, 0.05);
    } else if (quality === "overheat") {
      motorOscA.type = "sawtooth";
      motorOscB.type = "square";
      const jitter = 185 + Math.sin(performance.now() * 0.06) * 35;
      motorOscA.frequency.setTargetAtTime(jitter, now, 0.02);
      motorOscB.frequency.setTargetAtTime(247, now, 0.02);
      motorFilter.frequency.setTargetAtTime(1250, now, 0.04);
      motorGain.gain.setTargetAtTime(0.068, now, 0.04);
    }
  }

  /** Stone counterweight cracking / slamming sound. */
  function playStoneCrack() {
    const nowMs = performance.now();
    if (nowMs - lastCrackAt < 450) return;
    lastCrackAt = nowMs;
    playNoise(0.24, 420, 0.22);
    playTone(92, 0.18, "triangle", 0.16, 44);
  }

  /** Shadow proximity eerie warning sound. */
  function playShadowWarning() {
    const nowMs = performance.now();
    if (nowMs - lastShadowWarnAt < 1100) return;
    lastShadowWarnAt = nowMs;
    playTone(190, 0.32, "sine", 0.1, 118);
    playTone(285, 0.28, "triangle", 0.06, 175, 0.04);
  }

  /** Switch / pressure plate activation chime. */
  function playSwitch() {
    playTone(440, 0.11, "triangle", 0.13);
    playTone(659.25, 0.16, "sine", 0.12, null, 0.06);
  }

  /** Energy crystal pickup chime. */
  function playPickup() {
    playTone(587.33, 0.12, "sine", 0.14);
    playTone(880, 0.2, "sine", 0.14, null, 0.07);
  }

  /** Checkpoint stabilized fanfare. */
  function playCheckpoint() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => playTone(n, 0.22, "triangle", 0.13, null, idx * 0.07));
  }

  /** Player hit / damage thud. */
  function playDamage() {
    playNoise(0.18, 300, 0.26);
    playTone(130, 0.22, "sawtooth", 0.18, 52);
  }

  /** Level completion pentatonic celebration. */
  function playLevelComplete() {
    updateMotorRunning(false, "off");
    const pentatonic = [392, 440, 523.25, 587.33, 783.99];
    pentatonic.forEach((freq, i) => {
      playTone(freq, 0.34, "triangle", 0.15, null, i * 0.09);
    });
  }

  /** Grand Level 5 victory arpeggio. */
  function playVictory() {
    updateMotorRunning(false, "off");
    const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      playTone(freq, 0.5, "sine", 0.14, null, i * 0.11);
      playTone(freq * 0.5, 0.5, "triangle", 0.08, null, i * 0.11);
    });
  }

  /** Game Over solemn descending chord. */
  function playGameOver() {
    updateMotorRunning(false, "off");
    const notes = [329.63, 293.66, 246.94, 196];
    notes.forEach((freq, i) => {
      playTone(freq, 0.38, "sawtooth", 0.1, freq * 0.94, i * 0.14);
    });
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03);
    }
    if (muted) updateMotorRunning(false, "off");
  }

  function isMuted() {
    return muted;
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, val));
    if (masterGain && ctx && !muted) {
      masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.03);
    }
  }

  /** Suspend or resume Web Audio playback cleanly on pause / tab switch. */
  function setPaused(paused) {
    if (!ctx) return;
    if (paused) {
      updateMotorRunning(false, "off");
      if (ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
    } else if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }

  return {
    ensureContext,
    playWiperMove,
    playMotorActivate,
    playMotorDeactivate,
    updateMotorRunning,
    playStoneCrack,
    playShadowWarning,
    playSwitch,
    playPickup,
    playCheckpoint,
    playDamage,
    playLevelComplete,
    playVictory,
    playGameOver,
    setMuted,
    isMuted,
    setVolume,
    setPaused
  };
})();
