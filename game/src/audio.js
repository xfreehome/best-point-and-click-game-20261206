// Synthesized sound only: WebAudio oscillators and filtered noise, no files.
// The AudioContext is created on the first user gesture; before that every
// call is a no-op, so screenshot staging stays silent.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambient = null;
  }

  /** Create the context. Call from a user gesture (click / key). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
      this.startAmbient();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.05);
    }
  }

  // -- primitives ---------------------------------------------------------

  tone(freq, dur, type = 'sine', gain = 0.15, when = 0, slideTo = null) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noiseBurst(dur, filterFreq, gain = 0.12, when = 0, type = 'bandpass') {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  // -- game sounds --------------------------------------------------------

  click() {
    this.tone(660, 0.07, 'triangle', 0.12);
  }

  deny() {
    this.tone(180, 0.16, 'square', 0.07, 0, 140);
  }

  pickup() {
    this.tone(520, 0.09, 'triangle', 0.14);
    this.tone(780, 0.12, 'triangle', 0.14, 0.07);
  }

  rustle() {
    this.noiseBurst(0.28, 2400, 0.1, 0, 'highpass');
    this.noiseBurst(0.2, 1800, 0.07, 0.12, 'highpass');
  }

  unlock() {
    this.tone(300, 0.08, 'square', 0.08);
    this.tone(520, 0.1, 'triangle', 0.14, 0.09);
    this.tone(880, 0.16, 'triangle', 0.14, 0.18);
  }

  purr() {
    // A low, warm tremolo: three soft pulses at ~55 Hz.
    for (let i = 0; i < 3; i++) {
      this.tone(55, 0.28, 'sine', 0.16, i * 0.3);
      this.tone(82, 0.28, 'sine', 0.07, i * 0.3);
    }
  }

  win() {
    // A small rising arpeggio in C major.
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => this.tone(freq, 0.5, 'triangle', 0.16, i * 0.13));
    this.tone(1318.5, 0.9, 'sine', 0.1, 0.55);
  }

  begin() {
    this.tone(392, 0.2, 'triangle', 0.12);
    this.tone(523.25, 0.3, 'triangle', 0.12, 0.12);
  }

  // -- ambient bed: soft rain + a low fire murmur, both looped noise ----

  startAmbient() {
    if (!this.ctx || !this.master || this.ambient) return;
    const ctx = this.ctx;
    const makeLoop = (filterType, freq, gainValue) => {
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gainValue;
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start();
      return { src, g };
    };
    const rain = makeLoop('lowpass', 900, 0.035);
    const fire = makeLoop('bandpass', 320, 0.02);
    // The fire breathes: its gain sways slowly up and down.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(fire.g.gain);
    lfo.start();
    this.ambient = { rain, fire, lfo };
  }
}

/** Play the named world event on a SoundBank. Unknown events are silent. */
export function playEvent(sound, event) {
  if (!sound) return;
  switch (event) {
    case 'begin': sound.begin(); break;
    case 'click': sound.click(); break;
    case 'deny': sound.deny(); break;
    case 'pickup': sound.pickup(); break;
    case 'rustle': sound.rustle(); break;
    case 'unlock': sound.unlock(); break;
    case 'purr': sound.purr(); break;
    case 'win': sound.win(); break;
    default: break;
  }
}
