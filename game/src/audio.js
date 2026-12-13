// Tiny synthesized sound effects (WebAudio, no assets). Created lazily on the
// first user gesture; M toggles mute. Every call is safe before init.

let ctx = null;
let muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.07),
  move: () => tone(300, 0.12, 'triangle', 0.06, 420),
  swing: () => tone(900, 0.14, 'sawtooth', 0.05, 240),
  shoot: () => tone(1400, 0.16, 'sawtooth', 0.05, 500),
  hit: () => { tone(160, 0.16, 'square', 0.11, 70); tone(90, 0.2, 'sine', 0.14, 50); },
  crit: () => { tone(220, 0.2, 'square', 0.13, 60); tone(880, 0.18, 'triangle', 0.1, 1320, 0.03); },
  miss: () => tone(500, 0.18, 'sine', 0.06, 260),
  nova: () => { tone(120, 0.45, 'sawtooth', 0.13, 40); tone(700, 0.3, 'triangle', 0.07, 180); },
  heal: () => { tone(523, 0.16, 'sine', 0.09); tone(659, 0.16, 'sine', 0.09, null, 0.1); tone(784, 0.24, 'sine', 0.09, null, 0.2); },
  guard: () => tone(392, 0.2, 'triangle', 0.1, 330),
  fallen: () => tone(330, 0.5, 'triangle', 0.11, 110),
  turn: () => tone(440, 0.09, 'triangle', 0.06, 554),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.18)),
};
