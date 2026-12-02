// WORDROP — audio.js
// All sound is synthesized with the Web Audio API: short oscillator beeps
// and sweeps, no audio files, no network. Created lazily on the first user
// gesture so browsers allow it.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

// One note: an oscillator with a quick attack and an exponential decay.
// Wrapped so a browser that refuses audio (no gesture yet, headless run)
// can never break the game loop.
function note(freq, durMs, type, vol, whenMs = 0, slideTo = 0) {
  if (muted) return;
  let ac;
  try {
    ac = ensureCtx();
  } catch {
    return;
  }
  if (!ac) return;
  try {
    const t0 = ac.currentTime + whenMs / 1000;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + durMs / 1000);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.05);
  } catch {
    // Audio is decoration; a failure here must never stop the game.
  }
}

export const sfx = {
  move() { note(340, 55, 'square', 0.05); },
  land() { note(140, 90, 'sine', 0.12, 0, 70); },
  slam() { note(110, 130, 'sine', 0.16, 0, 55); note(220, 70, 'triangle', 0.06, 10); },
  // A found word plays a rising arpeggio; a golden word adds a sparkle on top.
  clear(gold) {
    const steps = [523, 659, 784, 1047];
    steps.forEach((f, i) => note(f, 130, 'triangle', 0.11, i * 55));
    if (gold) {
      note(1568, 200, 'sine', 0.09, 240);
      note(2093, 260, 'sine', 0.07, 320);
    }
  },
  chain(combo) {
    // Each chain level climbs a little higher.
    const base = 440 + combo * 110;
    note(base, 110, 'triangle', 0.1);
    note(base * 1.5, 160, 'triangle', 0.1, 70);
  },
  start() {
    [392, 523, 659].forEach((f, i) => note(f, 120, 'triangle', 0.1, i * 70));
  },
  over() {
    [392, 330, 262, 196].forEach((f, i) => note(f, 220, 'sine', 0.1, i * 130));
  },
  tick() { note(880, 40, 'square', 0.03); },
};
