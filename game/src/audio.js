// Procedural WebAudio sound effects — no audio files needed.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.06); },
  step() { noiseBurst(0.05, 0.03); },
  swing() { noiseBurst(0.12, 0.08); tone(220, 0.12, 'sawtooth', 0.04, 90); },
  shoot() { tone(900, 0.16, 'triangle', 0.07, 300); },
  hit() { noiseBurst(0.15, 0.14); tone(140, 0.15, 'square', 0.06, 70); },
  miss() { tone(500, 0.14, 'sine', 0.05, 240); },
  fireball() { noiseBurst(0.45, 0.18); tone(90, 0.45, 'sawtooth', 0.1, 40); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(659, 0.2, 'sine', 0.08, null, 0.1); tone(784, 0.28, 'sine', 0.08, null, 0.2); },
  curse() { tone(330, 0.3, 'sawtooth', 0.05, 165); },
  death() { tone(300, 0.4, 'triangle', 0.09, 60); },
  turn() { tone(440, 0.12, 'triangle', 0.07); tone(587, 0.16, 'triangle', 0.07, null, 0.11); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.09, null, i * 0.16)); },
};
