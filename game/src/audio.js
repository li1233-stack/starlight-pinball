// All sound is synthesised with WebAudio: short oscillators and noise bursts,
// no audio files and no network. The context is created lazily on the first
// user gesture, so browsers that block autoplay stay quiet until play starts.

let context = null;
let master = null;
let muted = false;

/** Create (or return) the shared AudioContext; null when audio is unavailable. */
function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
  } catch {
    context = null;
  }
  return context;
}

/** Unlock audio from a user gesture; safe to call any number of times. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** A short tone that slides from `fromHz` to `toHz` over `seconds`. */
function tone(fromHz, toHz, seconds, type, volume, when = 0) {
  const ctx = ensureContext();
  if (!ctx || !master || muted) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, fromHz), start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

/** A burst of filtered noise, for thuds and clicks. */
function noise(seconds, volume, cutoffHz) {
  const ctx = ensureContext();
  if (!ctx || !master || muted) return;
  const start = ctx.currentTime;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoffHz;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(start);
}

/** Named game sounds. Each is one small synth call, safe before unlock. */
export const sounds = {
  flipper() { noise(0.05, 0.5, 2400); tone(320, 180, 0.06, 'square', 0.12); },
  bumper() { tone(180, 60, 0.12, 'sine', 0.7); noise(0.06, 0.4, 900); },
  sling() { tone(240, 120, 0.08, 'triangle', 0.4); },
  target() { tone(660, 660, 0.09, 'square', 0.25); tone(990, 990, 0.12, 'square', 0.2, 0.07); },
  rollover() { tone(880, 1320, 0.1, 'sine', 0.3); },
  ramp() { tone(520, 1040, 0.18, 'sine', 0.35); },
  jackpot() {
    [523, 659, 784, 1047, 1319].forEach((hz, i) => tone(hz, hz, 0.22, 'triangle', 0.3, i * 0.07));
  },
  multiball() {
    [392, 523, 659, 784].forEach((hz, i) => tone(hz, hz * 1.5, 0.16, 'square', 0.2, i * 0.09));
  },
  launch() { noise(0.18, 0.35, 3000); tone(200, 700, 0.18, 'sawtooth', 0.12); },
  drain() { tone(320, 70, 0.5, 'sine', 0.4); },
  save() { tone(440, 880, 0.25, 'sine', 0.3); tone(880, 1320, 0.2, 'sine', 0.25, 0.12); },
  gameOver() {
    [392, 330, 262, 196].forEach((hz, i) => tone(hz, hz, 0.3, 'triangle', 0.28, i * 0.16));
  },
};

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
