// Synthesized sound effects: short WebAudio oscillator shapes, no audio files.
// The context is created lazily on the first user gesture and every call is
// guarded so a silent or blocked context never breaks play.

let ctx = null;

function ensureContext() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  const ac = ensureContext();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio is decoration; never let it interrupt a hand.
  }
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.08); },
  select() { tone(880, 0.07, 'triangle', 0.09, 0, 1180); },
  deselect() { tone(520, 0.06, 'triangle', 0.07, 0, 380); },
  deal() { tone(300, 0.08, 'square', 0.04, 0, 520); },
  discard() { tone(240, 0.12, 'sawtooth', 0.05, 0, 140); },
  playHand(type) {
    const base = 392 + type * 45;
    tone(base, 0.14, 'triangle', 0.12);
    tone(base * 1.25, 0.16, 'triangle', 0.11, 0.05);
    tone(base * 1.5, 0.2, 'triangle', 0.11, 0.1);
    if (type >= 7) tone(base * 2, 0.3, 'triangle', 0.12, 0.16);
  },
  damage(big) {
    tone(big ? 140 : 190, 0.22, 'sawtooth', 0.13, 0, 60);
    if (big) tone(90, 0.35, 'square', 0.1, 0.03, 45);
  },
  bomb() {
    tone(70, 0.4, 'sawtooth', 0.16, 0, 32);
    tone(1200, 0.08, 'square', 0.05, 0, 200);
  },
  hurt() { tone(220, 0.18, 'sawtooth', 0.1, 0, 110); },
  buy() {
    tone(988, 0.09, 'sine', 0.1);
    tone(1319, 0.14, 'sine', 0.1, 0.07);
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, 'triangle', 0.12, i * 0.11));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, i * 0.14));
  },
};
