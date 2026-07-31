/** Lightweight Web Audio SFX — no asset files required */
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(v) {
  muted = !!v;
  try {
    localStorage.setItem('attha-muted', muted ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function isMuted() {
  try {
    return localStorage.getItem('attha-muted') === '1';
  } catch {
    return muted;
  }
}

muted = isMuted();

function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export function playRoll() {
  tone(220, 0.05, 'triangle', 0.06, 0);
  tone(280, 0.05, 'triangle', 0.05, 0.06);
  tone(340, 0.08, 'triangle', 0.07, 0.12);
  tone(180, 0.1, 'square', 0.03, 0.18);
}

export function playMove() {
  tone(420, 0.07, 'sine', 0.06);
  tone(520, 0.09, 'sine', 0.05, 0.05);
}

export function playCapture() {
  tone(160, 0.12, 'sawtooth', 0.05);
  tone(120, 0.16, 'sawtooth', 0.04, 0.08);
  tone(90, 0.2, 'triangle', 0.05, 0.16);
}

export function playBonus() {
  tone(523, 0.08, 'sine', 0.06);
  tone(659, 0.08, 'sine', 0.06, 0.07);
  tone(784, 0.12, 'sine', 0.07, 0.14);
}

export function playWin() {
  ;[523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'sine', 0.07, i * 0.12));
}

export function playTap() {
  tone(600, 0.04, 'sine', 0.04);
}

export function playInvalid() {
  tone(140, 0.12, 'square', 0.04);
}
