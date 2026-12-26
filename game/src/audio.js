// Every sound in the game is synthesised here with WebAudio: footsteps that change with the
// ground, the creak of the sled, the wind and rain bed, and the small bright notes that mark
// a delivered letter or a gathered feather. No audio file is loaded.

let ctx = null;
let master = null;
let bed = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  const c = ensure();
  if (!c || muted) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g).connect(master);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noise(dur, gain, filterFreq, q = 1, delay = 0) {
  const c = ensure();
  if (!c || muted) return;
  const now = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(now);
}

export function playStep(surface, onSled) {
  if (onSled) {
    noise(0.16, 0.05, 320, 0.8);
    return;
  }
  if (surface === 'ford' || surface === 'water') noise(0.14, 0.07, 1400, 0.7);
  else if (surface === 'road' || surface === 'bridge') noise(0.07, 0.06, 520, 1.4);
  else if (surface === 'snow') noise(0.1, 0.05, 2200, 0.9);
  else if (surface === 'sand') noise(0.1, 0.045, 900, 0.6);
  else noise(0.08, 0.05, 700, 0.8);
}

export function playBump() {
  tone(110, 0.16, 'triangle', 0.16, 70);
}

export function playChime() {
  tone(660, 0.5, 'sine', 0.16);
  tone(880, 0.6, 'sine', 0.14, null, 0.12);
  tone(1320, 0.8, 'sine', 0.12, null, 0.26);
}

export function playPickup() {
  tone(880, 0.16, 'triangle', 0.13, 1320);
  tone(1320, 0.22, 'sine', 0.1, null, 0.08);
}

export function playHowl() {
  tone(260, 0.9, 'sawtooth', 0.07, 420);
  tone(420, 0.8, 'sawtooth', 0.05, 250, 0.5);
}

export function playBlip() {
  tone(520, 0.07, 'square', 0.05);
}

export function playCaught() {
  noise(0.3, 0.12, 300, 0.7);
  tone(180, 0.4, 'sawtooth', 0.1, 90);
}

export function playFlare(hit) {
  noise(0.22, 0.09, 980, 0.9);
  tone(740, 0.28, 'sine', 0.12, 520);
  if (hit) tone(1110, 0.34, 'triangle', 0.11, 880, 0.02);
}

// A quiet bed of wind (and rain) that follows the weather.
export function setAmbience(kind, night) {
  const c = ensure();
  if (!c) return;
  if (!bed) {
    const len = c.sampleRate * 2;
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    const g = c.createGain();
    g.gain.value = 0.0001;
    src.connect(filter).connect(g).connect(master);
    src.start();
    bed = { filter, gain: g };
  }
  const level = kind === 'rain' ? 0.05 : kind === 'wind' ? 0.045 : kind === 'fog' ? 0.012 : 0.02;
  const freq = kind === 'rain' ? 1400 : kind === 'wind' ? 700 : 380;
  bed.gain.gain.setTargetAtTime(muted ? 0 : level * (night ? 0.8 : 1), c.currentTime, 0.6);
  bed.filter.frequency.setTargetAtTime(freq, c.currentTime, 0.8);
}
