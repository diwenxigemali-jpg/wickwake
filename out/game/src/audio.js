// Procedural audio: every sound is synthesised with the Web Audio API at runtime.
// No audio files, no network. Starts after the first click or key press (browser gesture rules).

export function createAudio() {
  let ac = null, master = null, amb = null, wind = null, pad = null, started = false;
  let muted = false;
  let lastAmb = -1;

  function ensure() {
    if (ac) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ac.destination);
      return true;
    } catch (e) { ac = null; return false; }
  }

  function resume() {
    if (!ensure()) return;
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* ignore */ } }
    if (!started) startAmbient();
  }

  function env(gainNode, t0, a, d, peak) {
    gainNode.gain.cancelScheduledValues(t0);
    gainNode.gain.setValueAtTime(0.0001, t0);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }

  function tone(freq, dur, type, peak, when = 0, slideTo = 0) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    env(g, t0, Math.min(0.02, dur * 0.2), dur, peak);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  let noiseBuf = null;
  function noiseBurst(dur, peak, filterType, f0, f1, q = 1, when = 0) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = ac.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(f0, t0);
    if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    flt.Q.value = q;
    const g = ac.createGain();
    env(g, t0, Math.min(0.03, dur * 0.25), dur, peak);
    src.connect(flt); flt.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.08);
  }

  function startAmbient() {
    if (!ac || started) return;
    started = true;
    try {
      // night pad: two low triangles through a lowpass
      pad = ac.createGain();
      pad.gain.value = 0.0001;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.6;
      for (const [f, d] of [[55, 0], [82.41, 0.4], [110, -0.3], [164.81, 0.2]]) {
        const o = ac.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        o.detune.value = d * 14;
        const og = ac.createGain();
        og.gain.value = 0.22;
        o.connect(og); og.connect(lp);
        o.start();
      }
      lp.connect(pad); pad.connect(master);
      // slow swell on the pad
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ac.createGain(); lg.gain.value = 0.03;
      lfo.connect(lg); lg.connect(pad.gain); lfo.start();
      // wind bed
      wind = ac.createGain();
      wind.gain.value = 0.012;
      const wsrc = ac.createBufferSource();
      const buf = ac.createBuffer(1, ac.sampleRate * 2.5, ac.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = last; }
      wsrc.buffer = buf; wsrc.loop = true;
      const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 0.5;
      const wl = ac.createOscillator(); wl.frequency.value = 0.09;
      const wlg = ac.createGain(); wlg.gain.value = 180;
      wl.connect(wlg); wlg.connect(wf.frequency); wl.start();
      wsrc.connect(wf); wf.connect(wind); wind.connect(master); wsrc.start();
    } catch (e) { /* audio is a garnish; never let it break the game */ }
  }

  /** Night pad follows the darkness; call with env.dark. */
  function setAmbient(dark) {
    if (!ac || !pad) return;
    const v = Math.round(dark * 20) / 20;
    if (v === lastAmb) return;
    lastAmb = v;
    try {
      const t = ac.currentTime;
      pad.gain.setTargetAtTime(0.015 + v * 0.075, t, 1.2);
      wind.gain.setTargetAtTime(0.006 + (1 - v) * 0.014, t, 1.5);
    } catch (e) { /* ignore */ }
  }

  return {
    resume,
    setMuted(b) { muted = !!b; if (master) master.gain.value = muted ? 0 : 0.9; },
    isMuted() { return muted; },
    setAmbient,
    step() { noiseBurst(0.055, 0.05, 'bandpass', 190 + Math.random() * 60, 120, 1.1); },
    splash() { noiseBurst(0.2, 0.085, 'bandpass', 800 + Math.random() * 300, 420, 0.9); },
    flare() {
      noiseBurst(0.55, 0.16, 'bandpass', 320, 1500, 1.4);
      tone(660, 0.45, 'sine', 0.09, 0.02, 990);
      tone(990, 0.5, 'triangle', 0.05, 0.05, 1320);
    },
    moth() { tone(1318, 0.26, 'triangle', 0.075); tone(1760, 0.3, 'sine', 0.06, 0.05); },
    oil() { tone(523, 0.12, 'sine', 0.07); tone(659, 0.16, 'sine', 0.07, 0.08); },
    post() { tone(784, 0.14, 'sine', 0.05); },
    wake() {
      for (const [i, f] of [196, 293.66, 392, 493.88, 587.33].entries()) {
        tone(f, 1.9, i < 2 ? 'triangle' : 'sine', 0.085, i * 0.07);
      }
      tone(1174.66, 1.4, 'sine', 0.045, 0.3);
      noiseBurst(0.9, 0.05, 'bandpass', 420, 1800, 0.8, 0.05);
    },
    talk() { tone(392 + Math.random() * 80, 0.05, 'triangle', 0.035); },
    hurt() { tone(110, 0.3, 'sawtooth', 0.11, 0, 60); noiseBurst(0.22, 0.08, 'lowpass', 500, 180, 0.7); },
    collapse() { tone(220, 0.8, 'sine', 0.12, 0, 60); tone(146, 0.9, 'triangle', 0.07, 0.1, 50); },
    ui() { tone(760, 0.06, 'sine', 0.045); },
    save() { tone(880, 0.12, 'sine', 0.035); tone(1174, 0.18, 'sine', 0.03, 0.07); },
    dawn() {
      for (const [i, f] of [261.63, 329.63, 392, 523.25, 659.25].entries()) tone(f, 2.6, 'sine', 0.07, i * 0.12);
    },
  };
}