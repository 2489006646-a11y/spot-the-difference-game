// audio.js — tiny WebAudio sound effects, synthesised live (no audio files).
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const start = ac.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function setMuted(value) { muted = value; }
function isMuted() { return muted; }

// A bright two-note chime; rises with the combo so streaks feel rewarding.
function playFound(combo = 1) {
  const base = 660 * Math.pow(1.059, Math.min(combo - 1, 7));
  tone(base, 0, 0.22, 'sine', 0.18);
  tone(base * 1.5, 0.09, 0.3, 'sine', 0.16);
  tone(base * 2, 0.18, 0.34, 'triangle', 0.1);
}

function playMiss() {
  tone(196, 0, 0.2, 'square', 0.06);
  tone(147, 0.1, 0.26, 'square', 0.06);
}

function playHint() {
  tone(880, 0, 0.16, 'triangle', 0.12);
  tone(1174, 0.12, 0.24, 'triangle', 0.12);
}

function playTick() { tone(1046, 0, 0.07, 'sine', 0.07); }

function playWin() {
  [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
    tone(f, i * 0.13, 0.36, 'triangle', 0.16));
}

function playLose() {
  [392, 349, 311, 262].forEach((f, i) => tone(f, i * 0.18, 0.34, 'sine', 0.13));
}

function playClick() { tone(740, 0, 0.08, 'triangle', 0.08); }

window.sfx = { setMuted, isMuted, playFound, playMiss, playHint, playTick, playWin, playLose, playClick };
