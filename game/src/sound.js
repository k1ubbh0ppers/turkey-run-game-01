// All sound is synthesized with WebAudio in code: no audio files, no network. A tiny
// chiptune loop (plucked banjo-ish notes over a soft bass) plus one-shot effects. The
// AudioContext is created lazily on the first user gesture, so autoplay rules never block it.

const NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
const BASS = [130.81, 98.0, 110.0, 146.83];

export function createSound() {
  let context = null;
  let master = null;
  let musicTimer = null;
  let stepIndex = 0;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, start, duration, type, volume, slideTo) {
    if (context === null || muted) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function now() {
    return context === null ? 0 : context.currentTime;
  }

  function startMusic() {
    if (musicTimer !== null || !ensure()) return;
    musicTimer = window.setInterval(() => {
      if (muted || document.hidden) return;
      const t = now();
      const bar = Math.floor(stepIndex / 2) % 4;
      tone(NOTES[stepIndex % NOTES.length], t, 0.22, 'triangle', 0.12);
      if (stepIndex % 2 === 0) tone(BASS[bar], t, 0.4, 'sine', 0.14);
      stepIndex += 1;
    }, 230);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    /** Call from any user gesture; also starts the music loop. */
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume();
      startMusic();
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.35;
      return muted;
    },
    jump() {
      if (!ensure()) return;
      tone(420, now(), 0.16, 'square', 0.1, 840);
    },
    corn(golden) {
      if (!ensure()) return;
      const t = now();
      tone(golden ? 1046 : 880, t, 0.12, 'sine', 0.16);
      tone(golden ? 1318 : 1174, t + 0.07, 0.14, 'sine', 0.14);
    },
    hit() {
      if (!ensure()) return;
      const t = now();
      tone(220, t, 0.25, 'sawtooth', 0.2, 70);
      tone(90, t, 0.3, 'square', 0.14, 45);
    },
    caught() {
      if (!ensure()) return;
      const t = now();
      [392, 330, 262, 196].forEach((freq, i) => tone(freq, t + i * 0.22, 0.24, 'sawtooth', 0.16));
    },
    escaped() {
      if (!ensure()) return;
      const t = now();
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, t + i * 0.11, 0.22, 'triangle', 0.16));
    },
    stopMusic,
  };
}
